'use client';

/**
 * @deprecated Use useGeneration('image') from '@/hooks/useGeneration' instead.
 * This file is kept for backward compatibility during migration.
 */

import { useGeneration } from './useGeneration';
import type { GenerationState } from './useGeneration';

export type { GenerationState };

export function useImageGeneration() {
  const { state, generate } = useGeneration('image');
  return { state, generate };
}
