<?php
/**
 * Zonixtec HRMS – Backend API Gateway
 * Domain: https://team.zonixtec.com/backend
 * PHP: 8+
 */

// Buffer all output so stray whitespace from included files never corrupts headers
ob_start();

/* ============================
   CORS – Must be FIRST
   ============================ */

/**
 * Resolve the allowed origin and write all CORS response headers.
 * Extracted here to avoid the same list and logic being written twice
 * (once for OPTIONS preflight, once for all other requests).
 */
function applyCorsHeaders(): void
{
    static $allowedOrigins = [
        'http://localhost:5173',
        'http://localhost:3000',
        'https://team.zonixtec.com',
    ];

    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

    header('Access-Control-Allow-Origin: ' . (in_array($origin, $allowedOrigins, true) ? $origin : 'https://team.zonixtec.com'));
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
}

// Handle preflight OPTIONS request immediately
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    applyCorsHeaders();
    header('Access-Control-Max-Age: 86400');
    http_response_code(200);
    exit();
}

// Set CORS headers for all other requests
applyCorsHeaders();
header("Content-Type: application/json; charset=UTF-8");

error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/php_errors.log');

// Capture fatal errors (parse errors, class-not-found, etc.) and write to log + return JSON 500
register_shutdown_function(function () {
    $e = error_get_last();
    if ($e && in_array($e['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR])) {
        $msg = "[FATAL] {$e['message']} in {$e['file']} on line {$e['line']}";
        if (!headers_sent()) {
            http_response_code(500);
            header('Content-Type: application/json; charset=UTF-8');
        }
        while (ob_get_level() > 0) { ob_end_clean(); }
        $id = substr(md5(uniqid('', true)), 0, 8);
        error_log('[FATAL:' . $id . '] ' . $msg);
        echo json_encode(['success' => false, 'message' => 'Server error', 'error_ref' => $id]);
    }
});

// Centralized exception handler – catches any uncaught exception / Error and
// returns a consistent JSON 500 without leaking stack traces to the client.
set_exception_handler(function (\Throwable $e) {
    $id  = substr(md5(uniqid('', true)), 0, 8);
    $log = sprintf('[%s] Uncaught %s: %s in %s:%d', $id, get_class($e), $e->getMessage(), $e->getFile(), $e->getLine());
    error_log($log);
    while (ob_get_level() > 0) { ob_end_clean(); }
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json; charset=UTF-8');
    }
    echo json_encode(['success' => false, 'message' => 'An unexpected error occurred', 'error_ref' => $id]);
    exit();
});

// Centralized error handler – converts E_WARNING / E_NOTICE etc. to exceptions
// so they are caught by set_exception_handler above instead of silently corrupting output.
set_error_handler(function (int $severity, string $message, string $file, int $line): bool {
    if (!(error_reporting() & $severity)) {
        return false; // respect the @ operator
    }
    throw new \ErrorException($message, 0, $severity, $file, $line);
});

// Set Indian time
date_default_timezone_set('Asia/Kolkata');

/* ============================
   Load System Files
   ============================ */

require_once __DIR__ . '/config/constants.php';
require_once __DIR__ . '/helpers/response.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/helpers/validation.php';
require_once __DIR__ . '/helpers/datetime.php';
require_once __DIR__ . '/helpers/auth.php';
require_once __DIR__ . '/helpers/email.php';

// Auto-load helpers, repositories (flat + subdirs), and services (flat + subdirs)
foreach (glob(__DIR__ . '/helpers/*.php') ?: []          as $f) { require_once $f; }
foreach (glob(__DIR__ . '/repositories/*.php') ?: []     as $f) { require_once $f; }
foreach (glob(__DIR__ . '/repositories/*/*.php') ?: []   as $f) { require_once $f; }
foreach (glob(__DIR__ . '/services/*.php') ?: []         as $f) { require_once $f; }
foreach (glob(__DIR__ . '/services/*/*.php') ?: []       as $f) { require_once $f; }

// BaseController must be loaded before any controller file is required_once'd by the router
$baseCtrlPath = __DIR__ . '/controllers/BaseController.php';
if (file_exists($baseCtrlPath)) {
    require_once $baseCtrlPath;
}

require_once __DIR__ . '/routes/api.php';

/* ============================
   Upload Directories – Boot Init
   Idempotent: creates the directories with correct permissions on every
   boot if they do not already exist. Prevents 404 on fresh deployments.
   ============================ */
foreach ([UPLOAD_PATH, PROFILE_UPLOAD_PATH, DOCUMENT_UPLOAD_PATH, ANNOUNCEMENT_UPLOAD_PATH] as $dir) {
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
}

/* ============================
   Parse Request
   ============================ */

$requestUri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// Remove /backend prefix
$requestUri = str_replace('/backend', '', $requestUri);

$requestMethod = $_SERVER['REQUEST_METHOD'];

// Support HTTP method override for FormData (multipart uploads)
// When using FormData with PUT/DELETE, we send POST with _method query param
if ($requestMethod === 'POST' && isset($_GET['_method'])) {
    $overrideMethod = strtoupper($_GET['_method']);
    if (in_array($overrideMethod, ['PUT', 'PATCH', 'DELETE'])) {
        $requestMethod = $overrideMethod;
    }
}

/* ============================
   Static File Serving – Uploads
   Handles cases where nginx/Apache routes uploaded file
   requests to index.php (file missing, or no direct-serve config).
   ============================ */

if ($requestMethod === 'GET' && preg_match('#^/uploads/(.+)$#', $requestUri, $m)) {
    // Sanitise: prevent path traversal
    $relative = ltrim($m[1], '/');
    $relative = str_replace(['../', '..\\', "\0"], '', $relative);
    $filePath = rtrim(UPLOAD_PATH, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR
                . str_replace('/', DIRECTORY_SEPARATOR, $relative);
    $realUpload = realpath(UPLOAD_PATH);
    $realFile   = realpath($filePath);

    if ($realFile && $realUpload && strncmp($realFile, $realUpload, strlen($realUpload)) === 0
        && is_file($realFile)) {
        $ext = strtolower(pathinfo($realFile, PATHINFO_EXTENSION));
        $mimeMap = [
            'jpg'  => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'png'  => 'image/png',
            'gif'  => 'image/gif',
            'webp' => 'image/webp',
            'pdf'  => 'application/pdf',
        ];
        $mime = $mimeMap[$ext] ?? 'application/octet-stream';
        header('Content-Type: ' . $mime);
        header('Content-Length: ' . filesize($realFile));
        header('Cache-Control: public, max-age=2592000'); // 30 days
        header('X-Content-Type-Options: nosniff');
        readfile($realFile);
        exit;
    }

    // File not found – return clean 404 (no JSON body so browser fires img onError)
    http_response_code(404);
    header('Content-Type: text/plain');
    echo 'Not Found';
    exit;
}

/* ============================
   Route Request
   ============================ */

// Ping endpoint — no auth, no DB, no services. Tests if bootstrap is clean.
if ($requestUri === '/api/ping') {
    jsonResponse(['ok' => true, 'php' => PHP_VERSION, 'time' => date('Y-m-d H:i:s')]);
}

// Diagnostic endpoint — tests DB connection, loaded functions, and classes.
// Remove or protect in production once everything is stable.
if ($requestUri === '/api/debug') {
    $checks = [
        'php'       => PHP_VERSION,
        'time'      => date('Y-m-d H:i:s'),
        'functions' => [
            'validateRequest'   => function_exists('validateRequest'),
            'checkRateLimit'    => function_exists('checkRateLimit'),
            'requireAuth'       => function_exists('requireAuth'),
            'errorResponse'     => function_exists('errorResponse'),
            'jsonResponse'      => function_exists('jsonResponse'),
            'getDbConnection'   => function_exists('getDbConnection'),
        ],
        'classes' => [
            'BaseController'    => class_exists('BaseController'),
            'BaseRepository'    => class_exists('BaseRepository'),
            'AuthService'       => class_exists('AuthService'),
            'UserRepository'    => class_exists('UserRepository'),
            'ChatRepository'    => class_exists('ChatRepository'),
            'PayrollRepository' => class_exists('PayrollRepository'),
            'NotificationService' => class_exists('NotificationService'),
            'AnnouncementService' => class_exists('AnnouncementService'),
        ],
        'db' => false,
        'tables' => [],
    ];
    try {
        $pdo = getDbConnection();
        $checks['db'] = true;
        foreach (['users','rate_limits','attendance','leave_requests','payslips','notifications',
                   'conversations','messages','announcements','tickets','tasks'] as $t) {
            try {
                $pdo->query("SELECT 1 FROM `$t` LIMIT 1");
                $checks['tables'][$t] = 'OK';
            } catch (\Throwable $e) {
                $checks['tables'][$t] = 'MISSING or ERROR: ' . $e->getMessage();
            }
        }
        // Check critical columns
        try {
            $pdo->query("SELECT is_online, last_seen, device_fingerprint, device_locked FROM users LIMIT 1");
            $checks['user_columns'] = 'OK';
        } catch (\Throwable $e) {
            $checks['user_columns'] = 'MISSING: ' . $e->getMessage();
        }
    } catch (\Throwable $e) {
        $checks['db_error'] = $e->getMessage();
    }
    // List loaded helper files
    $checks['helper_files'] = array_map('basename', glob(__DIR__ . '/helpers/*.php') ?: []);
    jsonResponse($checks);
}

/* ============================
   Rate Limiting
   ============================ */
// Probabilistic cleanup (1% of requests) — keeps the rate_limits table lean
// without a dedicated cron job.
if (mt_rand(1, 100) === 1) {
    cleanupRateLimits();
}

// General API throttle: 200 requests / 60 s per IP.
// Auth endpoint brute-force limits are applied inside AuthController actions.
checkRateLimit('api:' . getClientIp(), RATE_LIMIT_API, RATE_LIMIT_API_WINDOW);

// Request validation middleware – enforces allowed methods, URI length,
// Content-Type hygiene, and body size before any controller runs.
if (function_exists('validateRequest')) {
    validateRequest($requestMethod, $requestUri);
}

routeRequest($requestMethod, $requestUri);
