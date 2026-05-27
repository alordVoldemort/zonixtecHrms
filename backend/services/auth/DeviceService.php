<?php
/**
 * DeviceService
 * Device fingerprinting, device lock enforcement, login completion,
 * heartbeat/offline signals, and admin device-management operations.
 */
class DeviceService
{
    private UserRepository $userRepo;
    private AuthRepository $authRepo;

    public function __construct()
    {
        $this->userRepo = new UserRepository();
        $this->authRepo = new AuthRepository();
    }

    // ─── Post-OTP Device Handling ─────────────────────────────────────────────

    /**
     * Called by OTPService after a successful OTP check.
     * Enforces device-lock for single-device roles, registers the device if new,
     * then calls completeLogin().
     *
     * Returns ['token', 'user'].
     */
    public function handlePostOtpDevice(array $user, ?string $clientFingerprint): array
    {
        $deviceFingerprint = $clientFingerprint ?: generateDeviceFingerprint();
        $isMultiDeviceRole = in_array($user['role'], MULTI_DEVICE_ROLES);

        if (!$isMultiDeviceRole) {
            if (!$user['device_locked']) {
                // First login — lock this device
                $this->userRepo->lockDevice($user['id'], $deviceFingerprint);
            } else {
                // Device already locked — verify fingerprint
                if ($user['device_fingerprint'] !== $deviceFingerprint) {
                    $this->authRepo->insertLoginLog(
                        $user['id'], $deviceFingerprint, 'blocked', 'Login blocked: device mismatch'
                    );
                    errorResponse(
                        'This account is already registered on another device. Please contact your admin to reset your device.',
                        403
                    );
                }
            }
        }

        $existing = $this->authRepo->findActiveDevice($user['id'], $deviceFingerprint);
        if ($existing) {
            return $this->completeLogin($user, (int) $existing['id'], $deviceFingerprint);
        }

        $deviceId = $this->authRepo->insertDevice($user['id'], $deviceFingerprint, $this->detectDeviceName());
        return $this->completeLogin($user, $deviceId, $deviceFingerprint);
    }

    // ─── Step 3: Explicit Device Verification ────────────────────────────────

    /**
     * Used when the frontend shows an explicit "register this device" step.
     * $data must include: device_name, requires_replacement (bool).
     *
     * Returns ['token', 'user'].
     */
    public function verifyDevice(int $userId, array $data): array
    {
        $user = $this->userRepo->findById($userId);
        if (!$user) errorResponse('User not found', 404);

        $deviceFingerprint = generateDeviceFingerprint();
        $isMultiDeviceRole = in_array($user['role'], MULTI_DEVICE_ROLES);

        if (!$isMultiDeviceRole && ($data['requires_replacement'] ?? false)) {
            $this->authRepo->deactivateAllDevices($user['id']);
        }

        $deviceId = $this->authRepo->insertDevice($user['id'], $deviceFingerprint, $data['device_name']);
        return $this->completeLogin($user, $deviceId, $deviceFingerprint);
    }

    // ─── Online Signals ───────────────────────────────────────────────────────

    public function heartbeat(array $user): void
    {
        $this->userRepo->setOnline($user['id'], true);
    }

    public function offline(array $user): void
    {
        $this->userRepo->setOnline($user['id'], false);
    }

    // ─── Admin: Reset Device Lock ─────────────────────────────────────────────

    /** Returns the full name of the affected user (for the success message). */
    public function adminResetDevice(array $admin, int $userId): string
    {
        $target = $this->userRepo->findById($userId);
        if (!$target) errorResponse('User not found', 404);

        $this->userRepo->clearDeviceLock($userId);
        $this->authRepo->deactivateAllDevices($userId);
        $this->authRepo->insertAuditLog(
            'device_reset',
            'user',
            $userId,
            $admin['id'],
            json_encode(['user' => $target['first_name'] . ' ' . $target['last_name']])
        );

        return $target['first_name'] . ' ' . $target['last_name'];
    }

    // ─── Admin: Device List ───────────────────────────────────────────────────

    public function adminDevices(string $search, int $page, int $perPage): array
    {
        $offset     = ($page - 1) * $perPage;
        $total      = $this->userRepo->countUsersForDeviceView($search);
        $users      = $this->userRepo->getUsersForDeviceView($search, $perPage, $offset);
        $totalPages = (int) ceil($total / $perPage);

        return [
            'items'      => $users,
            'pagination' => [
                'current_page' => $page,
                'per_page'     => $perPage,
                'total'        => $total,
                'total_pages'  => $totalPages,
            ],
        ];
    }

    // ─── Admin: Login Logs ────────────────────────────────────────────────────

    public function adminLoginLogs(array $filters, int $page, int $perPage): array
    {
        $offset     = ($page - 1) * $perPage;
        $total      = $this->authRepo->countLoginLogs($filters);
        $logs       = $this->authRepo->getLoginLogs($filters, $perPage, $offset);
        $totalPages = (int) ceil($total / $perPage);

        return [
            'items'      => $logs,
            'pagination' => [
                'current_page' => $page,
                'per_page'     => $perPage,
                'total'        => $total,
                'total_pages'  => $totalPages,
            ],
        ];
    }

    // ─── Private Helpers ─────────────────────────────────────────────────────

    private function completeLogin(array $user, int $deviceId, string $fingerprint): array
    {
        $this->userRepo->markLoggedIn($user['id']);
        $this->authRepo->updateDeviceLastUsed($deviceId);
        $this->authRepo->insertAuditLog('login', 'auth', $user['id'], $user['id']);
        $this->authRepo->insertLoginLog($user['id'], $fingerprint, 'success', 'Login successful');

        $token = generateJWT([
            'user_id'   => $user['id'],
            'role'      => $user['role'],
            'device_id' => $deviceId,
        ]);

        unset($user['password'], $user['otp'], $user['otp_expires_at']);

        return ['token' => $token, 'user' => $user];
    }

    private function detectDeviceName(): string
    {
        $ua = $_SERVER['HTTP_USER_AGENT'] ?? 'Unknown Device';
        if (str_contains($ua, 'Chrome'))  return 'Chrome Browser';
        if (str_contains($ua, 'Firefox')) return 'Firefox Browser';
        if (str_contains($ua, 'Safari'))  return 'Safari Browser';
        if (str_contains($ua, 'Edge'))    return 'Edge Browser';
        return 'Web Browser';
    }
}
