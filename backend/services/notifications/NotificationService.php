<?php
/**
 * NotificationService
 * Handles user notification CRUD and real-time broadcast to the signaling server.
 */
class NotificationService
{
    private NotificationRepository $repo;

    public function __construct()
    {
        $this->repo = new NotificationRepository();
    }

    // ─── CRUD ─────────────────────────────────────────────────────────────────

    public function getNotifications(array $user, bool $unreadOnly, int $page, int $perPage): array
    {
        $total       = $this->repo->count($user['id'], $unreadOnly);
        $unreadCount = $this->repo->unreadCount($user['id']);
        $offset      = ($page - 1) * $perPage;
        $items       = $this->repo->list($user['id'], $unreadOnly, $perPage, $offset);

        return [
            'notifications' => $items,
            'unread_count'  => $unreadCount,
            'pagination'    => [
                'current_page' => $page,
                'per_page'     => $perPage,
                'total'        => $total,
                'total_pages'  => (int) ceil($total / max(1, $perPage)),
            ],
        ];
    }

    public function markRead(int $id, int $userId): void
    {
        if ($this->repo->markRead($id, $userId) === 0) {
            errorResponse('Notification not found', 404);
        }
    }

    public function markAllRead(int $userId): int
    {
        return $this->repo->markAllRead($userId);
    }

    public function delete(int $id, int $userId): void
    {
        if ($this->repo->delete($id, $userId) === 0) {
            errorResponse('Notification not found', 404);
        }
    }

    // ─── Real-time broadcast ──────────────────────────────────────────────────

    /**
     * POST the latest attendance row to the signaling server.
     * Silently fails — real-time is optional and must not block the response.
     */
    public function broadcastAttendanceUpdate(int $userId, string $date): void
    {
        try {
            $repo = new AttendanceRepository();
            $row  = $repo->getAttendanceForBroadcast($userId, $date);
            if (!$row) return;

            $payload = json_encode([
                'date'            => $date,
                'user_id'         => $row['id'],
                'employee_id'     => $row['employee_id'],
                'first_name'      => $row['first_name'],
                'last_name'       => $row['last_name'],
                'designation'     => $row['designation'],
                'department_name' => $row['department_name'],
                'punch_in'        => $row['punch_in'],
                'punch_out'       => $row['punch_out'],
                'status'          => $row['status'],
                'working_hours'   => $row['working_hours'] !== null ? (float) $row['working_hours'] : null,
            ]);

            $ch = curl_init(SIGNALING_SERVER_URL . '/internal/attendance-update');
            curl_setopt_array($ch, [
                CURLOPT_POST           => true,
                CURLOPT_POSTFIELDS     => $payload,
                CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT        => 2,
                CURLOPT_SSL_VERIFYPEER => false,
            ]);
            curl_exec($ch);
            curl_close($ch);
        } catch (\Throwable $e) {
            // Silent fail
        }
    }
}

