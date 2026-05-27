<?php
/**
 * Authentication Controller
 * Thin HTTP layer — authentication, input parsing, and HTTP responses only.
 * All business logic is delegated to AuthService, OTPService, and DeviceService.
 */

class AuthController extends BaseController{
    private AuthService   $authService;
    private OTPService    $otpService;
    private DeviceService $deviceService;

    public function __construct()
    {
        $this->authService   = new AuthService();
        $this->otpService    = new OTPService();
        $this->deviceService = new DeviceService();
    }

    // ── Step 1: Login ────────────────────────────────────────────────────

    public function login(): void
    {
        checkRateLimit('login:' . getClientIp(), BRUTE_LOGIN_MAX, BRUTE_LOGIN_WINDOW, BRUTE_LOGIN_LOCKOUT);
        $data = validate(input(), [
            'email'    => 'required|email',
            'password' => 'required|min:6',
        ]);
        successResponse(
            $this->authService->login($data['email'], $data['password']),
            'OTP sent to your registered email'
        );
    }

    // ── Step 2: Verify OTP ───────────────────────────────────────────────

    public function verifyOtp(): void
    {
        checkRateLimit('otp_verify:' . getClientIp(), BRUTE_LOGIN_MAX, BRUTE_LOGIN_WINDOW, BRUTE_LOGIN_LOCKOUT);
        // Raw parse so we can also read fingerprint alongside the validated fields
        $raw    = json_decode(file_get_contents('php://input'), true) ?: input();
        $result = $this->otpService->verifyOtp($raw);
        successResponse($result, 'Login successful');
    }

    // ── Step 2b: Resend OTP ──────────────────────────────────────────────

    public function resendOtp(): void
    {
        checkRateLimit('otp_resend:' . getClientIp(), BRUTE_RESEND_MAX, BRUTE_RESEND_WINDOW, BRUTE_RESEND_LOCKOUT);
        $data = validate(input(), ['temp_token' => 'required']);
        successResponse($this->otpService->resendOtp($data['temp_token']), 'OTP resent successfully');
    }

    // ── Step 3: Verify Device ────────────────────────────────────────────

    public function verifyDevice(): void
    {
        $data = validate(input(), [
            'temp_token'  => 'required',
            'device_name' => 'required|min:2|max:100',
            'confirm'     => 'required|boolean',
        ]);

        if (!$data['confirm']) errorResponse('Device verification cancelled', 400);

        $payload = verifyJWT($data['temp_token']);
        if (!$payload || $payload['step'] !== 'device_verification') {
            errorResponse('Invalid or expired token', 401);
        }

        $result = $this->deviceService->verifyDevice((int) $payload['user_id'], [
            'device_name'          => $data['device_name'],
            'requires_replacement' => $payload['requires_replacement'] ?? false,
        ]);
        successResponse($result, 'Login successful');
    }

    // ── Heartbeat / Offline ──────────────────────────────────────────────

    public function heartbeat(): void
    {
        $this->deviceService->heartbeat(requireAuth());
        successResponse(['status' => 'ok']);
    }

    public function offline(): void
    {
        $this->deviceService->offline(requireAuth());
        successResponse(['status' => 'ok']);
    }

    // ── Logout ───────────────────────────────────────────────────────────

    public function logout(): void
    {
        $this->authService->logout(requireAuth());
        successResponse(null, 'Logged out successfully');
    }

    // ── Profile / Token ──────────────────────────────────────────────────

    public function me(): void
    {
        successResponse($this->authService->me(requireAuth()));
    }

    public function refresh(): void
    {
        successResponse($this->authService->refresh(requireAuth()), 'Token refreshed');
    }

    // ── Password Reset ───────────────────────────────────────────────────

    public function forgotPassword(): void
    {
        checkRateLimit('forgot:' . getClientIp(), BRUTE_FORGOT_MAX, BRUTE_FORGOT_WINDOW, BRUTE_FORGOT_LOCKOUT);
        $data   = validate(input(), ['email' => 'required|email']);
        $result = $this->authService->forgotPassword($data['email']);
        successResponse($result ?: null, 'If the email exists, a reset link will be sent');
    }

    public function resetPassword(): void
    {
        $data = validate(input(), [
            'token'    => 'required',
            'password' => 'required|strong_password|confirmed',
        ]);
        $this->authService->resetPassword($data['token'], $data['password']);
        successResponse(null, 'Password reset successfully');
    }

    // ── Admin: Device Management ─────────────────────────────────────────

    public function adminResetDevice(): void
    {
        $admin = requireRole([ROLE_SUPER_ADMIN, ROLE_HR_ADMIN, ROLE_VP]);
        $data  = validate(input(), ['user_id' => 'required|integer']);
        $name  = $this->deviceService->adminResetDevice($admin, (int) $data['user_id']);
        successResponse(null, "Device has been reset for $name");
    }

    public function adminDevices(): void
    {
        requireRole([ROLE_SUPER_ADMIN, ROLE_HR_ADMIN, ROLE_VP]);
        $search  = $_GET['search']   ?? '';
        $page    = max(1, (int) ($_GET['page']     ?? 1));
        $perPage = min(100, max(1, (int) ($_GET['per_page'] ?? 30)));
        successResponse($this->deviceService->adminDevices($search, $page, $perPage));
    }

    // ── Admin: Login Logs ────────────────────────────────────────────────

    public function adminLoginLogs(): void
    {
        requireRole([ROLE_SUPER_ADMIN, ROLE_HR_ADMIN, ROLE_VP]);
        $page    = max(1, (int) ($_GET['page']     ?? 1));
        $perPage = min(100, max(1, (int) ($_GET['per_page'] ?? 50)));
        $filters = array_filter([
            'user_id' => $_GET['user_id'] ?? '',
            'status'  => $_GET['status']  ?? '',
        ]);
        successResponse($this->deviceService->adminLoginLogs($filters, $page, $perPage));
    }
}
