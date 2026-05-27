<?php

class ProfileRepository extends BaseRepository
{
    public function getProfile(int $id): ?array
    {
        $stmt = $this->pdo->prepare('
            SELECT u.*,
                   d.name       AS department_name,
                   m.first_name AS manager_first_name,
                   m.last_name  AS manager_last_name,
                   m.email      AS manager_email
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN users m ON u.reporting_to = m.id
            WHERE u.id = ?
        ');
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    public function updateProfile(int $id, array $updates, array $params): void
    {
        $this->pdo->prepare('UPDATE users SET ' . implode(', ', $updates) . ' WHERE id = ?')
            ->execute($params);
    }

    public function getOldPhoto(int $id): ?string
    {
        $stmt = $this->pdo->prepare('SELECT profile_photo FROM users WHERE id = ?');
        $stmt->execute([$id]);
        $val = $stmt->fetchColumn();
        return $val ?: null;
    }

    public function updatePhoto(int $id, string $filename): void
    {
        $this->pdo->prepare('UPDATE users SET profile_photo = ?, updated_at = NOW() WHERE id = ?')
            ->execute([$filename, $id]);
    }

    public function getPasswordHash(int $id): ?string
    {
        $stmt = $this->pdo->prepare('SELECT password FROM users WHERE id = ?');
        $stmt->execute([$id]);
        $val = $stmt->fetchColumn();
        return $val ?: null;
    }

    public function updatePassword(int $id, string $hash): void
    {
        $this->pdo->prepare('UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?')
            ->execute([$hash, $id]);
    }

    public function getDevices(int $userId): array
    {
        $stmt = $this->pdo->prepare('
            SELECT id, device_name, ip_address, is_active, created_at, last_used_at
            FROM user_devices
            WHERE user_id = ?
            ORDER BY last_used_at DESC
        ');
        $stmt->execute([$userId]);
        return $stmt->fetchAll();
    }

    public function findDevice(int $deviceId, int $userId): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM user_devices WHERE id = ? AND user_id = ?');
        $stmt->execute([$deviceId, $userId]);
        return $stmt->fetch() ?: null;
    }

    public function deleteDevice(int $deviceId): void
    {
        $this->pdo->prepare('DELETE FROM user_devices WHERE id = ?')->execute([$deviceId]);
    }
}
