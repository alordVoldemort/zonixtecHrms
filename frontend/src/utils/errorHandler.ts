/**
 * Centralised error message extractor.
 *
 * Priority order:
 *   1. Axios response body  →  error.response.data.message
 *   2. Plain JS Error       →  error.message
 *   3. Fallback string      →  provided default or generic message
 */
export function getErrorMessage(
  error: unknown,
  fallback = 'An unexpected error occurred. Please try again.',
): string {
  if (error == null) return fallback;

  // Axios / fetch response with a body
  const axiosMsg = (
    error as { response?: { data?: { message?: string } } }
  )?.response?.data?.message;
  if (axiosMsg && typeof axiosMsg === 'string') return axiosMsg;

  // Standard JS Error
  if (error instanceof Error && error.message) return error.message;

  // String thrown directly
  if (typeof error === 'string' && error.length > 0) return error;

  return fallback;
}
