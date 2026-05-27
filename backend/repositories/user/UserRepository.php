<?php
/**
 * UserRepository
 * All PDO queries against the users table, plus related department / manager lookups.
 */
class UserRepository extends BaseRepository
{
    // ─── Lookups ──────────────────────────────────────────────────────────────

    public function findByEmail(string $email): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM users WHERE email = ?');
        $stmt->execute([$email]);
        return $stmt->fetch() ?: null;
    }

    public function findById(int $id): ?array
    {
        $stmt = $this->pdo->prepare('SELECT * FROM users WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    /** Lightweight fetch used during OTP verification (avoids selecting all columns). */
    public function findOtpFields(int $id): ?array
    {
        $stmt = $this->pdo->prepare('SELECT id, otp, otp_expires_at FROM users WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    public function findByResetToken(string $token): ?array
    {
        $stmt = $this->pdo->prepare(
            'SELECT * FROM users WHERE reset_token = ? AND reset_token_expires_at > NOW()'
        );
        $stmt->execute([$token]);
        return $stmt->fetch() ?: null;
    }

    // ─── OTP ─────────────────────────────────────────────────────────────────

    public function setOtp(int $id, string $otp, string $expiry): void
    {
        $this->pdo->prepare('UPDATE users SET otp = ?, otp_expires_at = ? WHERE id = ?')
            ->execute([$otp, $expiry, $id]);
    }

    public function clearOtp(int $id): void
    {
        $this->pdo->prepare('UPDATE users SET otp = NULL, otp_expires_at = NULL WHERE id = ?')
            ->execute([$id]);
    }

    // ─── Device Lock ──────────────────────────────────────────────────────────

    public function lockDevice(int $id, string $fingerprint): void
    {
        $this->pdo->prepare('UPDATE users SET device_fingerprint = ?, device_locked = 1 WHERE id = ?')
            ->execute([$fingerprint, $id]);
    }

    public function clearDeviceLock(int $id): void
    {
        $this->pdo->prepare('UPDATE users SET device_fingerprint = NULL, device_locked = 0 WHERE id = ?')
            ->execute([$id]);
    }

    // ─── Online Status ────────────────────────────────────────────────────────

    public function markLoggedIn(int $id): void
    {
        $this->pdo->prepare(
            'UPDATE users SET last_login_at = NOW(), is_online = 1, last_seen = NOW() WHERE id = ?'
        )->execute([$id]);
    }

    public function setOnline(int $id, bool $online): void
    {
        $this->pdo->prepare('UPDATE users SET is_online = ?, last_seen = NOW() WHERE id = ?')
            ->execute([$online ? 1 : 0, $id]);
    }

    public function markLoggedOut(int $id): void
    {
        $this->pdo->prepare(
            'UPDATE users SET is_online = 0, last_seen = NOW(), last_login_at = NOW() WHERE id = ?'
        )->execute([$id]);
    }

    // ─── Password / Reset ─────────────────────────────────────────────────────

    public function setResetToken(int $id, string $token, string $expiry): void
    {
        $this->pdo->prepare('UPDATE users SET reset_token = ?, reset_token_expires_at = ? WHERE id = ?')
            ->execute([$token, $expiry, $id]);
    }

    public function updatePasswordAndClearToken(int $id, string $hashedPassword): void
    {
        $this->pdo->prepare(
            'UPDATE users SET password = ?, reset_token = NULL, reset_token_expires_at = NULL WHERE id = ?'
        )->execute([$hashedPassword, $id]);
    }

    // ─── Profile Enrichment ───────────────────────────────────────────────────

    public function getDepartmentName(int $deptId): ?string
    {
        $stmt = $this->pdo->prepare('SELECT name FROM departments WHERE id = ?');
        $stmt->execute([$deptId]);
        $val = $stmt->fetchColumn();
        return $val !== false ? (string) $val : null;
    }

    public function getManagerInfo(int $managerId): ?array
    {
        $stmt = $this->pdo->prepare(
            'SELECT id, first_name, last_name, email FROM users WHERE id = ?'
        );
        $stmt->execute([$managerId]);
        return $stmt->fetch() ?: null;
    }

    // ─── Admin Device View ────────────────────────────────────────────────────

    public function countUsersForDeviceView(string $search): int
    {
        [$where, $params] = $this->buildSearchWhere($search);
        $stmt = $this->pdo->prepare("SELECT COUNT(*) FROM users u $where");
        $stmt->execute($params);
        return (int) $stmt->fetchColumn();
    }

    public function getUsersForDeviceView(string $search, int $limit, int $offset): array
    {
        [$where, $params] = $this->buildSearchWhere($search);
        // LIMIT/OFFSET are integers — safe to interpolate directly
        $stmt = $this->pdo->prepare("
            SELECT u.id, u.employee_id, u.first_name, u.last_name, u.email, u.role,
                   u.profile_photo, u.device_fingerprint, u.device_locked, u.last_login_at, u.status,
                   (SELECT COUNT(*) FROM user_devices d WHERE d.user_id = u.id AND d.is_active = 1) AS active_devices,
                   (SELECT ll.login_time FROM login_logs ll WHERE ll.user_id = u.id ORDER BY ll.login_time DESC LIMIT 1) AS last_login_log
            FROM users u
            $where
            ORDER BY u.first_name ASC
            LIMIT $limit OFFSET $offset
        ");
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    private function buildSearchWhere(string $search): array
    {
        if (!$search) return ['', []];
        $like = "%$search%";
        return [
            'WHERE (u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ? OR u.employee_id LIKE ?)',
            [$like, $like, $like, $like],
        ];
    }
}
