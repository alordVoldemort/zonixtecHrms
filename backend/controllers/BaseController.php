<?php
/**
 * BaseController
 *
 * All controllers extend this class. The router calls dispatch() rather than
 * invoking controller actions directly, so every public action method is
 * automatically wrapped in a try/catch — no boilerplate needed in subclasses.
 *
 * Error handling layers (outermost → innermost):
 *   1. set_exception_handler in index.php   – absolute last resort
 *   2. Router try/catch in api.php          – fallback if dispatch() somehow throws
 *   3. BaseController::dispatch()           – per-controller, per-action (THIS CLASS)
 *   4. Individual method try/catch          – for intentional partial error recovery
 */
abstract class BaseController
{
    /**
     * Invoke a controller action with automatic error handling.
     *
     * Called by the router instead of call_user_func_array([$controller, $action]).
     * Catches any \Throwable thrown by the action, logs it with an opaque
     * reference ID, and returns a clean JSON 500 — no internal details reach
     * the client.
     *
     * @param string $action   Controller method name
     * @param array  $params   Route parameters (e.g. {id} from the URL)
     */
    public function dispatch(string $action, array $params): void
    {
        try {
            call_user_func_array([$this, $action], $params);
        } catch (\Throwable $e) {
            $ref = substr(md5(uniqid('', true)), 0, 8);
            error_log(sprintf(
                '[Controller:%s] %s@%s — %s: %s in %s:%d',
                $ref,
                static::class,
                $action,
                get_class($e),
                $e->getMessage(),
                $e->getFile(),
                $e->getLine()
            ));
            errorResponse('An error occurred. Please try again. [ref:' . $ref . ']', 500);
        }
    }
}
