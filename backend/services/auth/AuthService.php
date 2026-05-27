<?php
/**
 * AuthService
 * Core authentication flow: login, logout, profile, token refresh, password reset.
 */
class AuthService
{
    private UserRepository $userRepo;
    private AuthRepository $authRepo;

    public function __construct()
    {
        $this->userRepo = new UserRepository();
        $this->authRepo = new AuthRepository();
    }

    // ─── Login (Step 1) ───────────────────────────────────────────────────────

    public function login(string $email, string $password): array
    {
        $user = $this->userRepo->findByEmail($email);

        if (!$user || !verifyPassword($password, $user['password'])) {
            errorResponse('Invalid credentials', 401);
        }

        if ($user['status'] !== 'active') {
            errorResponse('Account is not active. Please contact HR.', 403);
        }

        $otp         = generateOTP();
        $otpExpiryTs = time() + OTP_EXPIRY;
        $otpExpiry   = date('Y-m-d H:i:s', $otpExpiryTs);

        $this->userRepo->setOtp($user['id'], $otp, $otpExpiry);

        error_log("OTP Generated: $otp, Expires at: $otpExpiry (timestamp: $otpExpiryTs), Current time: " . time());

        $emailSent = sendOTPEmail($user['email'], $otp, $user['first_name'] ?? 'User');
        if (!$emailSent) {
            error_log("Failed to send OTP email to: {$user['email']}");
        }

        $tempToken = generateJWT([
            'user_id' => $user['id'],
            'step'    => 'otp_verification',
            'exp'     => $otpExpiryTs,
        ]);

        return [
            'temp_token' => $tempToken,
            'email'      => maskEmail($user['email']),
            'otp_sent'   => $emailSent,
            'dev_otp'    => $otp, // TODO: Remove in production
        ];
    }

    // ─── Logout ───────────────────────────────────────────────────────────────

    public function logout(array $user): void
    {
        $today       = nowIST('Y-m-d');
        $currentTime = nowIST('H:i:s');

        $att = $this->authRepo->findOpenPunchIn($user['id'], $today);
        if ($att) {
            $startSec     = strtotime('1970-01-01 ' . $att['punch_in']);
            $endSec       = strtotime('1970-01-01 ' . $currentTime);
            $workingHours = max(0, ($endSec - $startSec) / 3600);
            $this->authRepo->autoPunchOutOnLogout($att['id'], $currentTime, $workingHours);
        }

        $this->userRepo->markLoggedOut($user['id']);
        $this->authRepo->insertAuditLog('logout', 'auth', $user['id'], $user['id']);
    }

    // ─── Current User ─────────────────────────────────────────────────────────

    public function me(array $user): array
    {
        unset($user['password'], $user['otp'], $user['otp_expires_at']);

        if (!empty($user['department_id'])) {
            $user['department'] = $this->userRepo->getDepartmentName((int) $user['department_id']);
        }

        if (!empty($user['reporting_to'])) {
            $user['manager'] = $this->userRepo->getManagerInfo((int) $user['reporting_to']);
        }

        return $user;
    }

    // ─── Token Refresh ────────────────────────────────────────────────────────

    public function refresh(array $user): array
    {
        return [
            'token' => generateJWT(['user_id' => $user['id'], 'role' => $user['role']]),
        ];
    }

    // ─── Forgot Password ──────────────────────────────────────────────────────

    /** Returns token data (for dev) or empty array when email is not found. */
    public function forgotPassword(string $email): array
    {
        $user = $this->userRepo->findByEmail($email);
        if (!$user) return []; // Always return success to prevent email enumeration

        $resetToken  = bin2hex(random_bytes(32));
        $resetExpiry = date('Y-m-d H:i:s', time() + 3600);

        $this->userRepo->setResetToken($user['id'], $resetToken, $resetExpiry);

        // TODO: Send reset email

        return ['dev_reset_token' => $resetToken];
    }

    // ─── Reset Password ───────────────────────────────────────────────────────

    public function resetPassword(string $token, string $password): void
    {
        $user = $this->userRepo->findByResetToken($token);
        if (!$user) errorResponse('Invalid or expired reset token', 401);

        $this->userRepo->updatePasswordAndClearToken($user['id'], hashPassword($password));
    }
}
