<?php
/**
 * OTPService
 * OTP verification and resend logic (Steps 2 and 2b of the login flow).
 * After a successful OTP, delegates to DeviceService for device handling and login completion.
 */
class OTPService
{
    private UserRepository $userRepo;
    private DeviceService  $deviceService;

    public function __construct()
    {
        $this->userRepo      = new UserRepository();
        $this->deviceService = new DeviceService();
    }

    // ─── Verify OTP ───────────────────────────────────────────────────────────

    /**
     * Validates the OTP from raw request input (JSON body).
     * Returns ['token', 'user'] on success.
     */
    public function verifyOtp(array $rawInput): array
    {
        $tempToken = $rawInput['temp_token'] ?? null;
        $otp       = $rawInput['otp']        ?? null;

        // Inline validation (raw input, cannot use validate() here)
        $errors = [];
        if (empty($tempToken))              $errors['temp_token'] = ['Temp token is required'];
        if (empty($otp))                    $errors['otp']        = ['OTP is required'];
        elseif (strlen((string) $otp) !== 6) $errors['otp']       = ['OTP must be exactly 6 digits'];

        if (!empty($errors)) errorResponse('Validation failed', 422, $errors);

        $payload = verifyJWT($tempToken);
        if (!$payload || $payload['step'] !== 'otp_verification') {
            errorResponse('Invalid or expired token', 401);
        }

        $userOtp = $this->userRepo->findOtpFields((int) $payload['user_id']);
        if (!$userOtp) errorResponse('User not found', 404);

        if (empty($userOtp['otp'])) {
            error_log("OTP Verify FAILED - OTP is empty for user {$userOtp['id']}. OTP was already used or not generated.");
            errorResponse('OTP has already been used. Please login again to get a new OTP.', 401);
        }

        if ($userOtp['otp'] !== (string) $otp) {
            error_log("OTP Verify FAILED - OTP mismatch. Expected: {$userOtp['otp']}, Got: $otp");
            errorResponse('Invalid OTP. Please check and try again.', 401);
        }

        $otpExpiresAt = strtotime($userOtp['otp_expires_at']);
        $currentTime  = time();
        error_log("OTP Verify - Stored expiry: {$userOtp['otp_expires_at']}, Parsed timestamp: $otpExpiresAt, Current time: $currentTime, Diff: " . ($otpExpiresAt - $currentTime) . " seconds");

        // 60-second buffer for clock-sync issues
        if ($otpExpiresAt < ($currentTime - 60)) {
            errorResponse('OTP has expired. Please request a new one.', 401);
        }

        // OTP is valid — fetch full user and clear the OTP
        $user = $this->userRepo->findById((int) $payload['user_id']);
        error_log("OTP Valid - User ID: {$user['id']}, Role: {$user['role']}");

        $this->userRepo->clearOtp($user['id']);
        error_log("OTP Cleared for user: {$user['id']}");

        return $this->deviceService->handlePostOtpDevice($user, $rawInput['fingerprint'] ?? null);
    }

    // ─── Resend OTP ───────────────────────────────────────────────────────────

    public function resendOtp(string $tempToken): array
    {
        $payload = verifyJWT($tempToken);
        if (!$payload || $payload['step'] !== 'otp_verification') {
            errorResponse('Invalid or expired token', 401);
        }

        $user = $this->userRepo->findById((int) $payload['user_id']);
        if (!$user) errorResponse('User not found', 404);

        $otp       = generateOTP();
        $otpExpiry = date('Y-m-d H:i:s', time() + OTP_EXPIRY);

        $this->userRepo->setOtp($user['id'], $otp, $otpExpiry);
        sendOTPEmail($user['email'], $otp, $user['first_name'] ?? 'User');

        $newTempToken = generateJWT([
            'user_id' => $user['id'],
            'step'    => 'otp_verification',
            'exp'     => time() + OTP_EXPIRY,
        ]);

        return [
            'temp_token' => $newTempToken,
            'otp_sent'   => true,
            'dev_otp'    => $otp, // Remove in production
        ];
    }
}
