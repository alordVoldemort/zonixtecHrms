<?php

class HelpRepository extends BaseRepository
{
    public function count(array $conditions, array $params): int
    {
        $where = $conditions ? 'WHERE ' . implode(' AND ', $conditions) : '';
        $stmt  = $this->pdo->prepare("SELECT COUNT(*) FROM tickets t $where");
        $stmt->execute($params);
        return (int) $stmt->fetchColumn();
    }

    public function list(array $conditions, array $params, int $limit, int $offset): array
    {
        $where = $conditions ? 'WHERE ' . implode(' AND ', $conditions) : '';
        $stmt  = $this->pdo->prepare("
            SELECT t.*,
                   u.first_name, u.last_name, u.employee_id,
                   a.first_name AS assignee_first_name, a.last_name AS assignee_last_name
            FROM tickets t
            LEFT JOIN users u ON t.user_id = u.id
            LEFT JOIN users a ON t.assigned_to = a.id
            $where
            ORDER BY
                CASE t.priority
                    WHEN 'urgent' THEN 1
                    WHEN 'high'   THEN 2
                    WHEN 'medium' THEN 3
                    ELSE 4
                END,
                t.created_at DESC
            LIMIT $limit OFFSET $offset
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function find(int $id): ?array
    {
        $stmt = $this->pdo->prepare('
            SELECT t.*,
                   u.first_name, u.last_name, u.employee_id, u.email,
                   a.first_name AS assignee_first_name, a.last_name AS assignee_last_name
            FROM tickets t
            LEFT JOIN users u ON t.user_id = u.id
            LEFT JOIN users a ON t.assigned_to = a.id
            WHERE t.id = ?
        ');
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    public function generateTicketNumber(): string
    {
        $stmt = $this->pdo->query('SELECT COUNT(*) + 1 FROM tickets');
        return 'TKT-' . str_pad((int) $stmt->fetchColumn(), 6, '0', STR_PAD_LEFT);
    }

    public function create(string $number, int $userId, string $category, string $subject, string $description, string $priority): int
    {
        $this->pdo->prepare('
            INSERT INTO tickets (ticket_number, user_id, category, subject, description, priority, status, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, "open", NOW(), NOW())
        ')->execute([$number, $userId, $category, $subject, $description, $priority]);
        return (int) $this->pdo->lastInsertId();
    }

    public function update(int $id, array $updates, array $params): void
    {
        $this->pdo->prepare('UPDATE tickets SET ' . implode(', ', $updates) . ' WHERE id = ?')
            ->execute($params);
    }

    public function getReplies(int $ticketId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT tr.*, u.first_name, u.last_name, u.role
            FROM ticket_replies tr
            JOIN users u ON tr.user_id = u.id
            WHERE tr.ticket_id = ?
            ORDER BY tr.created_at ASC
        ');
        $stmt->execute([$ticketId]);
        return $stmt->fetchAll();
    }

    public function addReply(int $ticketId, int $userId, string $message): int
    {
        $this->pdo->prepare('
            INSERT INTO ticket_replies (ticket_id, user_id, message, created_at)
            VALUES (?, ?, ?, NOW())
        ')->execute([$ticketId, $userId, $message]);
        return (int) $this->pdo->lastInsertId();
    }

    public function setStatus(int $id, string $status): void
    {
        $this->pdo->prepare('UPDATE tickets SET status = ?, updated_at = NOW() WHERE id = ?')
            ->execute([$status, $id]);
    }

    public function close(int $id): void
    {
        $this->pdo->prepare('UPDATE tickets SET status = "closed", closed_at = NOW(), updated_at = NOW() WHERE id = ?')
            ->execute([$id]);
    }

    public function getAdmins(): array
    {
        return $this->pdo->query('SELECT id FROM users WHERE role IN ("hr_admin","super_admin") AND status = "active"')
            ->fetchAll();
    }

    public function insertNotification(int $userId, string $type, string $title, string $message, string $refType, int $refId): void
    {
        $this->pdo->prepare('
            INSERT INTO notifications (user_id, type, title, message, reference_type, reference_id, created_at)
            VALUES (?, ?, ?, ?, ?, ?, NOW())
        ')->execute([$userId, $type, $title, $message, $refType, $refId]);
    }

    public function getStats(): array
    {
        return $this->pdo->query('
            SELECT
                COUNT(*) AS total,
                COUNT(CASE WHEN status = "open"        THEN 1 END) AS open,
                COUNT(CASE WHEN status = "in_progress" THEN 1 END) AS in_progress,
                COUNT(CASE WHEN status = "resolved"    THEN 1 END) AS resolved,
                COUNT(CASE WHEN status = "closed"      THEN 1 END) AS closed
            FROM tickets
        ')->fetch();
    }

    public function getStatsByCategory(): array
    {
        return $this->pdo->query('SELECT category, COUNT(*) AS count FROM tickets GROUP BY category')
            ->fetchAll();
    }

    public function getStatsByPriority(): array
    {
        return $this->pdo->query('
            SELECT priority, COUNT(*) AS count
            FROM tickets
            WHERE status IN ("open","in_progress")
            GROUP BY priority
        ')->fetchAll();
    }

    public function getRecentTickets(int $limit): array
    {
        $stmt = $this->pdo->prepare('
            SELECT t.*, u.first_name, u.last_name
            FROM tickets t
            LEFT JOIN users u ON t.user_id = u.id
            ORDER BY t.created_at DESC
            LIMIT ?
        ');
        $stmt->execute([$limit]);
        return $stmt->fetchAll();
    }
}
