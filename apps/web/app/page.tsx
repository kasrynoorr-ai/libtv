'use client';

import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { InfiniteCanvas } from '@/components/canvas/InfiniteCanvas';

export default function HomePage() {
  return (
    <AppShell>
      <InfiniteCanvas />
    </AppShell>
  );
}
