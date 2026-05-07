import { NextRequest, NextResponse } from 'next/server';

/**
 * API Key authentication middleware for Agent API endpoints.
 * Validates the X-LibTV-API-Key header against configured keys.
 */

interface AuthResult {
  authenticated: boolean;
  userId?: string;
  error?: string;
}

/**
 * Validate the API key from the request headers.
 * In production, look up the key in the database and return the associated user.
 */
export function validateApiKey(req: NextRequest): AuthResult {
  const apiKey = req.headers.get('X-LibTV-API-Key');

  if (!apiKey) {
    return {
      authenticated: false,
      error: 'Missing API key. Provide it in the X-LibTV-API-Key header.',
    };
  }

  // Mock validation: accept any non-empty key for development
  // In production: const user = await prisma.user.findUnique({ where: { apiKey } })
  if (apiKey.length < 8) {
    return {
      authenticated: false,
      error: 'Invalid API key format.',
    };
  }

  return {
    authenticated: true,
    userId: 'mock-user-id',
  };
}

/**
 * Higher-order function to protect API routes with API key auth.
 */
export function withApiKeyAuth(
  handler: (req: NextRequest, userId: string) => Promise<NextResponse>
) {
  return async (req: NextRequest): Promise<NextResponse> => {
    const auth = validateApiKey(req);

    if (!auth.authenticated) {
      return NextResponse.json(
        { success: false, error: auth.error },
        { status: 401 }
      );
    }

    return handler(req, auth.userId!);
  };
}
