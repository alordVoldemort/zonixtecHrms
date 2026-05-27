<?php
/**
 * Response Helper Functions
 */

/**
 * Send JSON response
 * 
 * @param mixed $data Response data
 * @param int $statusCode HTTP status code
 */
function jsonResponse($data, int $statusCode = 200): void
{
    // Discard any stray output (whitespace from included files, debug output, etc.)
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode($data);
    exit();
}

/**
 * Success response
 * 
 * @param mixed $data Response data
 * @param string $message Success message
 * @param int $statusCode HTTP status code
 */
function successResponse($data = null, string $message = 'Success', int $statusCode = 200): void
{
    jsonResponse([
        'success' => true,
        'message' => $message,
        'data' => $data
    ], $statusCode);
}

/**
 * Error response
 * 
 * @param string $message Error message
 * @param int $statusCode HTTP status code
 * @param array $errors Additional error details
 */
function errorResponse(string $message, int $statusCode = 400, array $errors = []): void
{
    $response = [
        'success' => false,
        'message' => $message
    ];
    
    if (!empty($errors)) {
        $response['errors'] = $errors;
    }
    
    jsonResponse($response, $statusCode);
}

/**
 * Validation error response
 * 
 * @param array $errors Validation errors
 */
function validationError(array $errors): void
{
    errorResponse('Validation failed', 422, $errors);
}

/**
 * Paginated response
 * 
 * @param array $data Data items
 * @param int $total Total count
 * @param int $page Current page
 * @param int $perPage Items per page
 */
function paginatedResponse(array $data, int $total, int $page, int $perPage): void
{
    successResponse([
        'items' => $data,
        'pagination' => [
            'current_page' => $page,
            'per_page' => $perPage,
            'total' => $total,
            'total_pages' => ceil($total / $perPage),
            'has_more' => ($page * $perPage) < $total
        ]
    ]);
}
