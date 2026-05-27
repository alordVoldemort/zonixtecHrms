<?php
/**
 * Middleware Helper
 *
 * Runs early in the request lifecycle (called from index.php before routing) to
 * enforce baseline HTTP-level rules before any controller code executes.
 */

/**
 * Validate the incoming HTTP request at the middleware layer.
 *
 * Checks:
 *  1. Allowed HTTP methods only
 *  2. URI length limit (guards against path-traversal probes and oversized URIs)
 *  3. Content-Type requirement for state-mutating requests
 *  4. Request body size limit
 *
 * @param string $method  Resolved HTTP method (may already be overridden via _method)
 * @param string $uri     Resolved request URI (query string already stripped by caller)
 */
function validateRequest(string $method, string $uri): void
{
    // 1. Allowed HTTP methods
    static $allowedMethods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'];
    if (!in_array($method, $allowedMethods, true)) {
        http_response_code(405);
        header('Allow: ' . implode(', ', $allowedMethods));
        jsonResponse(['success' => false, 'message' => 'Method not allowed'], 405);
    }

    // 2. URI length guard (2 KB is more than enough for any legitimate route)
    if (strlen($uri) > 2048) {
        jsonResponse(['success' => false, 'message' => 'URI too long'], 414);
    }

    // 3. Content-Type enforcement for mutation methods
    //    Exempt multipart/form-data (file uploads handled by PHP natively).
    if (in_array($method, ['POST', 'PUT', 'PATCH'], true)) {
        $contentType = strtolower($_SERVER['CONTENT_TYPE'] ?? $_SERVER['HTTP_CONTENT_TYPE'] ?? '');
        $hasBody     = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0
                       || !empty(file_get_contents('php://input'));

        if ($hasBody && $contentType !== '') {
            $isJson      = str_contains($contentType, 'application/json');
            $isForm      = str_contains($contentType, 'application/x-www-form-urlencoded');
            $isMultipart = str_contains($contentType, 'multipart/form-data');

            if (!$isJson && !$isForm && !$isMultipart) {
                jsonResponse(['success' => false, 'message' => 'Unsupported Media Type'], 415);
            }
        }
    }

    // 4. Request body size limit (10 MB – mirrors common PHP upload_max_filesize defaults)
    $contentLength = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($contentLength > 10 * 1024 * 1024) {
        jsonResponse(['success' => false, 'message' => 'Request entity too large'], 413);
    }
}
