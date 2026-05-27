<?php

class HelpService
{
    private HelpRepository $repo;

    public function __construct()
    {
        $this->repo = new HelpRepository();
    }

    public function list(array $user, ?string $status, ?string $priority, int $page, int $perPage): array
    {
        $conditions = [];
        $params     = [];

        if (!hasMinimumRole($user, 'hr_admin')) {
            $conditions[] = 't.user_id = ?';
            $params[]     = $user['id'];
        }
        if ($status) {
            $conditions[] = 't.status = ?';
            $params[]     = $status;
        }
        if ($priority) {
            $conditions[] = 't.priority = ?';
            $params[]     = $priority;
        }

        $total  = $this->repo->count($conditions, $params);
        $offset = ($page - 1) * $perPage;
        $items  = $this->repo->list($conditions, $params, $perPage, $offset);

        return ['items' => $items, 'total' => $total, 'page' => $page, 'per_page' => $perPage];
    }

    public function create(array $user, array $data): array
    {
        $number   = $this->repo->generateTicketNumber();
        $ticketId = $this->repo->create(
            $number,
            $user['id'],
            $data['category'],
            $data['subject'],
            $data['description'],
            $data['priority'] ?? 'medium'
        );

        foreach ($this->repo->getAdmins() as $admin) {
            $this->repo->insertNotification(
                $admin['id'],
                'new_ticket',
                'New Support Ticket',
                "New ticket from {$user['first_name']} {$user['last_name']}: {$data['subject']}",
                'ticket',
                $ticketId
            );
        }

        return ['id' => $ticketId, 'ticket_number' => $number];
    }

    public function show(int $id, array $user): array
    {
        $ticket = $this->repo->find($id);
        if (!$ticket) {
            errorResponse('Ticket not found', 404);
        }
        if ((int) $ticket['user_id'] !== (int) $user['id'] && !hasMinimumRole($user, 'hr_admin')) {
            errorResponse('Access denied', 403);
        }
        $ticket['replies'] = $this->repo->getReplies($id);
        return $ticket;
    }

    public function update(int $id, array $data): void
    {
        $ticket = $this->repo->find($id);
        if (!$ticket) {
            errorResponse('Ticket not found', 404);
        }

        $allowed = ['status', 'priority', 'assigned_to'];
        $updates = [];
        $params  = [];
        foreach ($allowed as $field) {
            if (isset($data[$field])) {
                $updates[] = "$field = ?";
                $params[]  = $data[$field];
            }
        }
        if (empty($updates)) {
            errorResponse('No fields to update', 400);
        }
        $updates[] = 'updated_at = NOW()';
        $params[]  = $id;
        $this->repo->update($id, $updates, $params);

        if (isset($data['status']) && $data['status'] !== $ticket['status']) {
            $this->repo->insertNotification(
                $ticket['user_id'],
                'ticket_updated',
                'Ticket Updated',
                "Your ticket #{$ticket['ticket_number']} status changed to {$data['status']}",
                'ticket',
                $id
            );
        }
    }

    public function reply(int $id, array $user, string $message): array
    {
        $ticket = $this->repo->find($id);
        if (!$ticket) {
            errorResponse('Ticket not found', 404);
        }
        if ((int) $ticket['user_id'] !== (int) $user['id'] && !hasMinimumRole($user, 'hr_admin')) {
            errorResponse('Access denied', 403);
        }
        if ($ticket['status'] === 'closed') {
            errorResponse('Cannot reply to closed ticket', 400);
        }

        $replyId = $this->repo->addReply($id, $user['id'], $message);

        if (hasMinimumRole($user, 'hr_admin') && $ticket['status'] === 'open') {
            $this->repo->setStatus($id, 'in_progress');
        }

        $notifyId = (int) $ticket['user_id'] === (int) $user['id']
            ? $ticket['assigned_to']
            : $ticket['user_id'];

        if ($notifyId) {
            $this->repo->insertNotification(
                $notifyId,
                'ticket_reply',
                'New Reply on Ticket',
                "New reply on ticket #{$ticket['ticket_number']}",
                'ticket',
                $id
            );
        }

        return ['id' => $replyId, 'message' => $message, 'created_at' => nowIST()];
    }

    public function close(int $id, array $user): void
    {
        $ticket = $this->repo->find($id);
        if (!$ticket) {
            errorResponse('Ticket not found', 404);
        }
        if ((int) $ticket['user_id'] !== (int) $user['id'] && !hasMinimumRole($user, 'hr_admin')) {
            errorResponse('Access denied', 403);
        }
        $this->repo->close($id);
    }

    public function assign(int $id, int $assignedTo): void
    {
        $ticket = $this->repo->find($id);
        if (!$ticket) {
            errorResponse('Ticket not found', 404);
        }
        $updates = ['assigned_to = ?', 'updated_at = NOW()'];
        $params  = [$assignedTo, $id];
        $this->repo->update($id, $updates, $params);
        $this->repo->insertNotification(
            $assignedTo,
            'ticket_assigned',
            'Ticket Assigned',
            "You have been assigned ticket #{$ticket['ticket_number']}",
            'ticket',
            $id
        );
    }

    public function getStats(): array
    {
        return [
            'overall'     => $this->repo->getStats(),
            'by_category' => $this->repo->getStatsByCategory(),
            'by_priority' => $this->repo->getStatsByPriority(),
            'recent'      => $this->repo->getRecentTickets(5),
        ];
    }
}
