'use client';

import React, { type ReactNode } from 'react';
import { ErrorBoundary } from './ErrorBoundary';

/**
 * Client component wrapper to apply ErrorBoundary at the root layout level.
 * Next.js root layouts are server components and cannot directly use
 * class-based error boundaries.
 */
export function ErrorBoundaryWrapper({ children }: { children: ReactNode }) {
  return <ErrorBoundary>{children}</ErrorBoundary>;
}
