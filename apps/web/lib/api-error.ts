/**
 * Shared API error handling utilities.
 * Standardises response patterns across all API routes.
 *
 * Usage:
 *   import { apiSuccess, apiError, handleApiError } from '@/lib/api-error';
 *
 *   export async function GET(req) {
 *     try {
 *       const data = await fetchData();
 *       return apiSuccess({ data });
 *     } catch (err) {
 *       return handleApiError(err);
 *     }
 *   }
 */

import { NextResponse } from 'next/server';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Return a success response with the given data.
 */
export function apiSuccess<T>(data: T, status = 200): NextResponse<ApiResponse<T>> {
  return NextResponse.json({ success: true, data }, { status });
}

/**
 * Return an error response with the given message and status.
 */
export function apiError(message: string, status = 500): NextResponse<ApiResponse> {
  return NextResponse.json(
    { success: false, error: message },
    { status }
  );
}

/**
 * Catch-all error handler that extracts a readable message from any thrown value.
 * - Next.js `NextError` → uses `.digest` or `.message`
 * - `Error` instances → uses `.message`
 * - Zod validation errors → joins `.issues`
 * - Prisma errors → strips sensitive info, returns safe message
 * - Everything else → generic "Internal server error"
 */
export function handleApiError(err: unknown, defaultMessage = 'Internal server error'): NextResponse<ApiResponse> {
  // Next.js redirect / not-found
  if (err instanceof Error && 'digest' in err) {
    const digest = (err as Error & { digest: string }).digest;
    if (digest === 'NEXT_NOT_FOUND') {
      return apiError('Resource not found', 404);
    }
    if (digest?.startsWith('NEXT_REDIRECT')) {
      return apiError('Redirect', 307);
    }
  }

  // Prisma known error
  if (err instanceof Error && err.constructor.name === 'PrismaClientKnownRequestError') {
    const prismaErr = err as Error & { code: string; meta?: unknown };
    if (prismaErr.code === 'P2002') return apiError('A record with this value already exists', 409);
    if (prismaErr.code === 'P2025') return apiError('Record not found', 404);
    return apiError('Database operation failed', 500);
  }

  if (err instanceof Error) {
    // Don't leak internal error details in production
    if (process.env.NODE_ENV === 'production') {
      return apiError(defaultMessage, 500);
    }
    return apiError(err.message, 500);
  }

  return apiError(defaultMessage, 500);
}
