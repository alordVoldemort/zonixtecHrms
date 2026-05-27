    <?php
    /**
     * AuthRepository
     * All PDO queries for auth infrastructure tables:
     * user_devices, login_logs, audit_logs, and the logout auto-punch-out helper.
     */
    class AuthRepository extends BaseRepository
    {
        // ─── User Devices ─────────────────────────────────────────────────────────

        public function findActiveDevice(int $userId, string $fingerprint): ?array
        {
            $stmt = $this->pdo->prepare(
                'SELECT * FROM user_devices WHERE user_id = ? AND fingerprint = ? AND is_active = 1'
            );
            $stmt->execute([$userId, $fingerprint]);
            return $stmt->fetch() ?: null;
        }

        public function insertDevice(int $userId, string $fingerprint, string $deviceName): int
        {
            $this->pdo->prepare(
                'INSERT INTO user_devices (user_id, fingerprint, device_name, ip_address, user_agent, is_active, created_at, last_used_at)
                VALUES (?, ?, ?, ?, ?, 1, NOW(), NOW())'
            )->execute([
                $userId,
                $fingerprint,
                $deviceName,
                $_SERVER['REMOTE_ADDR']    ?? '',
                $_SERVER['HTTP_USER_AGENT'] ?? '',
            ]);
            return (int) $this->pdo->lastInsertId();
        }

        public function updateDeviceLastUsed(int $deviceId): void
        {
            $this->pdo->prepare('UPDATE user_devices SET last_used_at = NOW() WHERE id = ?')
                ->execute([$deviceId]);
        }

        public function deactivateAllDevices(int $userId): void
        {
            $this->pdo->prepare('UPDATE user_devices SET is_active = 0 WHERE user_id = ?')
                ->execute([$userId]);
        }

        // ─── Login Logs ───────────────────────────────────────────────────────────

        public function insertLoginLog(int $userId, string $fingerprint, string $status, string $message): void
        {
            try {
                $this->pdo->prepare(
                    'INSERT INTO login_logs (user_id, device_fingerprint, ip_address, user_agent, status, message, login_time)
                    VALUES (?, ?, ?, ?, ?, ?, NOW())'
                )->execute([
                    $userId,
                    $fingerprint,
                    $_SERVER['REMOTE_ADDR']    ?? null,
                    $_SERVER['HTTP_USER_AGENT'] ?? null,
                    $status,
                    $message,
                ]);
            } catch (\Exception $e) {
                error_log('Failed to write login_log: ' . $e->getMessage());
            }
        }

        public function countLoginLogs(array $filters): int
        {
            [$where, $params] = $this->buildLoginLogWhere($filters);
            $stmt = $this->pdo->prepare("SELECT COUNT(*) FROM login_logs l $where");
            $stmt->execute($params);
            return (int) $stmt->fetchColumn();
        }

        public function getLoginLogs(array $filters, int $limit, int $offset): array
        {
            [$where, $params] = $this->buildLoginLogWhere($filters);
            $stmt = $this->pdo->prepare("
                SELECT l.*, u.first_name, u.last_name, u.email, u.employee_id, u.profile_photo
                FROM login_logs l
                LEFT JOIN users u ON u.id = l.user_id
                $where
                ORDER BY l.login_time DESC
                LIMIT $limit OFFSET $offset
            ");
            $stmt->execute($params);
            return $stmt->fetchAll();
        }

        private function buildLoginLogWhere(array $filters): array
        {
            $clauses = [];
            $params  = [];
            if (!empty($filters['user_id'])) {
                $clauses[] = 'l.user_id = ?';
                $params[]  = (int) $filters['user_id'];
            }
            if (!empty($filters['status'])) {
                $clauses[] = 'l.status = ?';
                $params[]  = $filters['status'];
            }
            return [$clauses ? 'WHERE ' . implode(' AND ', $clauses) : '', $params];
        }

        // ─── Audit Logs ───────────────────────────────────────────────────────────

        /** $newData is null for login/logout entries; pass JSON string for device_reset etc. */
        public function insertAuditLog(
            string  $action,
            string  $targetType,
            int     $targetId,
            int     $performedBy,
            ?string $newData = null
        ): void {
            $this->pdo->prepare(
                'INSERT INTO audit_logs (action, target_type, target_id, new_data, performed_by, ip_address, user_agent, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, NOW())'
            )->execute([
                $action,
                $targetType,
                $targetId,
                $newData,
                $performedBy,
                $_SERVER['REMOTE_ADDR']    ?? null,
                $_SERVER['HTTP_USER_AGENT'] ?? null,
            ]);
        }

        // ─── Attendance (logout auto punch-out) ───────────────────────────────────

        public function findOpenPunchIn(int $userId, string $date): ?array
        {
            $stmt = $this->pdo->prepare(
                'SELECT id, punch_in FROM attendance
                WHERE user_id = ? AND date = ? AND punch_in IS NOT NULL AND punch_out IS NULL'
            );
            $stmt->execute([$userId, $date]);
            return $stmt->fetch() ?: null;
        }

        public function autoPunchOutOnLogout(int $attId, string $punchOut, float $workingHours): void
        {
            $this->pdo->prepare(
                "UPDATE attendance
                SET punch_out = ?, working_hours = ?,
                    notes = CONCAT(COALESCE(notes,''), ' [Punched out on logout]'),
                    updated_at = NOW()
                WHERE id = ?"
            )->execute([$punchOut, round($workingHours, 2), $attId]);
        }
    }
