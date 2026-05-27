<?php
/**
 * Authentication Helper Functions
 * 
 * Handles JWT token generation, validation, and user authentication
 */

/**
 * Generate JWT token
 * 
 * @param array $payload Token payload
 * @return string JWT token
 */
function generateJWT(array $payload): string
{
    $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
    $header = base64UrlEncode($header);
    
    $payload['iat'] = time();
    $payload['exp'] = time() + JWT_EXPIRY;
    $payload = json_encode($payload);
    $payload = base64UrlEncode($payload);
    
    $signature = hash_hmac('sha256', "$header.$payload", JWT_SECRET, true);
    $signature = base64UrlEncode($signature);
    
    return "$header.$payload.$signature";
}

/**
 * Verify and decode JWT token
 * 
 * @param string $token JWT token
 * @return array|null Decoded payload or null if invalid
 */
function verifyJWT(string $token): ?array
{
    $parts = explode('.', $token);
    
    if (count($parts) !== 3) {
        return null;
    }
    
    [$header, $payload, $signature] = $parts;

    // Verify algorithm claim to prevent algorithm confusion attacks
    $decodedHeader = json_decode(base64UrlDecode($header), true);
    if (!$decodedHeader || ($decodedHeader['alg'] ?? '') !== 'HS256') {
        return null;
    }

    $expectedSignature = base64UrlEncode(
        hash_hmac('sha256', "$header.$payload", JWT_SECRET, true)
    );
    
    if (!hash_equals($expectedSignature, $signature)) {
        return null;
    }
    
    $payload = json_decode(base64UrlDecode($payload), true);
    
    if (!$payload || !isset($payload['exp']) || $payload['exp'] < time()) {
        return null;
    }

    if (isset($payload['nbf']) && $payload['nbf'] > time()) {
        return null;
    }

    return $payload;
}

/**
 * Base64 URL encode
 * 
 * @param string $data Data to encode
 * @return string Encoded string
 */
function base64UrlEncode(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

/**
 * Base64 URL decode
 * 
 * @param string $data Data to decode
 * @return string Decoded string
 */
function base64UrlDecode(string $data): string
{
    return base64_decode(strtr($data, '-_', '+/'));
}

/**
 * Get authenticated user from request
 * 
 * @return array|null User data or null if not authenticated
 */
function getAuthUser(): ?array
{
    $token = null;
    
    // First check Authorization header
    $headers = getallheaders();
    $authHeader = $headers['Authorization'] ?? '';
    
    if (preg_match('/Bearer\s+(.+)/', $authHeader, $matches)) {
        $token = $matches[1];
    }
    
    // Fallback to query parameter (for PDF download links)
    if (!$token && isset($_GET['token'])) {
        $token = $_GET['token'];
    }
    
    if (!$token) {
        return null;
    }
    
    $payload = verifyJWT($token);
    
    if (!$payload || !isset($payload['user_id'])) {
        return null;
    }
    
    $pdo = getDbConnection();
    $stmt = $pdo->prepare('SELECT * FROM users WHERE id = ? AND status = "active"');
    $stmt->execute([$payload['user_id']]);

    $user = $stmt->fetch();
    if (!$user) {
        return null;
    }

    // Strip sensitive fields before returning to any caller
    foreach (['password', 'otp', 'otp_expires_at', 'reset_token', 'reset_token_expires_at'] as $sensitiveField) {
        unset($user[$sensitiveField]);
    }

    return $user;
}

/**
 * Require authentication
 * 
 * @return array User data
 */
function requireAuth(): array
{
    $user = getAuthUser();
    
    if (!$user) {
        errorResponse('Unauthorized', 401);
    }
    
    // Update last_login_at to track online status (throttled to every 5 minutes)
    updateUserActivity($user['id']);
    
    return $user;
}

/**
 * Update user's last activity timestamp (throttled)
 * Only updates if last update was more than 5 minutes ago
 * 
 * @param int $userId User ID
 */
function updateUserActivity(int $userId): void
{
    static $updated = [];
    
    // Throttle: only update once per request and once per 5 minutes
    if (isset($updated[$userId])) {
        return;
    }
    $updated[$userId] = true;
    
    try {
        $pdo = getDbConnection();
        // Only update if last_login_at is more than 5 minutes old
        $stmt = $pdo->prepare('
            UPDATE users 
            SET last_login_at = NOW() 
            WHERE id = ? 
            AND (last_login_at IS NULL OR last_login_at < DATE_SUB(NOW(), INTERVAL 5 MINUTE))
        ');
        $stmt->execute([$userId]);
    } catch (Exception $e) {
        // Silently fail - don't break the actual request
        error_log("Failed to update user activity: " . $e->getMessage());
    }
}

/**
 * Require specific role(s)
 * 
 * @param array|string $roles Required role(s)
 * @return array User data
 */
function requireRole($roles): array
{
    $user = requireAuth();
    $roles = (array) $roles;
    
    if (!in_array($user['role'], $roles)) {
        errorResponse('Forbidden', 403);
    }
    
    return $user;
}

/**
 * Check if user has minimum role level
 * 
 * @param array $user User data
 * @param string $minRole Minimum required role
 * @return bool
 */
function hasMinimumRole(array $user, string $minRole): bool
{
    $hierarchy = ROLE_HIERARCHY;
    $userLevel = $hierarchy[$user['role']] ?? -1;
    $minLevel  = $hierarchy[$minRole]      ?? 0;
    return $userLevel >= $minLevel;
}

/**
 * Generate OTP
 * 
 * @param int $length OTP length
 * @return string OTP
 */
function generateOTP(int $length = 6): string
{
    return str_pad((string) random_int(0, pow(10, $length) - 1), $length, '0', STR_PAD_LEFT);
}

/**
 * Hash password
 * 
 * @param string $password Plain password
 * @return string Hashed password
 */
function hashPassword(string $password): string
{
    return password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
}

/**
 * Verify password
 * 
 * @param string $password Plain password
 * @param string $hash Hashed password
 * @return bool
 */
function verifyPassword(string $password, string $hash): bool
{
    return password_verify($password, $hash);
}

/**
 * Generate device fingerprint
 * 
 * @return string Device fingerprint
 */
function generateDeviceFingerprint(): string
{
    $data = [
        $_SERVER['HTTP_USER_AGENT'] ?? '',
        $_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '',
        $_SERVER['HTTP_ACCEPT_ENCODING'] ?? '',
    ];
    
    return hash('sha256', implode('|', $data));
}

/**
 * Mask email address for privacy
 * Shows first 2 characters and domain only
 * 
 * @param string $email Email address
 * @return string Masked email (e.g., ad***@gmail.com)
 */
function maskEmail(string $email): string
{
    $parts = explode('@', $email);
    if (count($parts) !== 2) {
        return '***@***.com';
    }
    
    $name = $parts[0];
    $domain = $parts[1];
    
    $visibleChars = min(2, strlen($name));
    $maskedName = substr($name, 0, $visibleChars) . str_repeat('*', max(3, strlen($name) - $visibleChars));
    
    return $maskedName . '@' . $domain;
}
