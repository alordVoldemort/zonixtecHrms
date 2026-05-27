<?php

class NotificationRepository extends BaseRepository
{
    public function count(int $userId, bool $unreadOnly): int
    {
        $sql = 'SELECT COUNT(*) FROM notifications WHERE user_id = ?';
        $params = [$userId];
        if ($unreadOnly) { $sql .= ' AND is_read = 0'; }
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return (int) $stmt->fetchColumn();
    }

    public function unreadCount(int $userId): int
    {
        $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0');
        $stmt->execute([$userId]);
        return (int) $stmt->fetchColumn();
    }

    public function list(int $userId, bool $unreadOnly, int $limit, int $offset): array
    {
        $where = 'WHERE user_id = ?';
        $params = [$userId];
        if ($unreadOnly) { $where .= ' AND is_read = 0'; }
        $stmt = $this->pdo->prepare("
            SELECT * FROM notifications $where
            ORDER BY created_at DESC
            LIMIT $limit OFFSET $offset
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public function markRead(int $id, int $userId): int
    {
        $stmt = $this->pdo->prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $userId]);
        return $stmt->rowCount();
    }

    public function markAllRead(int $userId): int
    {
        $stmt = $this->pdo->prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0');
        $stmt->execute([$userId]);
        return $stmt->rowCount();
    }

    public function delete(int $id, int $userId): int
    {
        $stmt = $this->pdo->prepare('DELETE FROM notifications WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $userId]);
        return $stmt->rowCount();
    }
}
