<?php

class EmailRepository extends BaseRepository
{
    public function count(array $conditions, array $params): int
    {
        $where = $conditions ? 'WHERE ' . implode(' AND ', $conditions) : '';
        $stmt  = $this->pdo->prepare("SELECT COUNT(*) FROM email_logs el $where");
        $stmt->execute($params);
        return (int) $stmt->fetchColumn();
    }

    public function list(array $conditions, array $params, int $limit, int $offset): array
    {
        $where = $conditions ? 'WHERE ' . implode(' AND ', $conditions) : '';
        $stmt  = $this->pdo->prepare("
            SELECT
                el.id, el.from_email, el.from_name, el.to_email, el.to_name,
                el.subject, el.email_type, el.status, el.error_message, el.sent_at,
                u.first_name, u.last_name, u.employee_id, u.profile_photo
            FROM email_logs el
            LEFT JOIN users u ON u.id = el.user_id
            $where
            ORDER BY el.sent_at DESC
            LIMIT $limit OFFSET $offset
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function find(int $id): ?array
    {
        $stmt = $this->pdo->prepare("
            SELECT el.*, u.first_name, u.last_name, u.employee_id, u.profile_photo
            FROM email_logs el
            LEFT JOIN users u ON u.id = el.user_id
            WHERE el.id = ?
        ");
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }
}
