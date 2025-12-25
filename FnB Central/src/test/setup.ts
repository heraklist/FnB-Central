import { vi } from 'vitest';

// 1. Δημιουργία και εξαγωγή του mockInvoke
export const mockInvoke = vi.fn();

// 2. Mocking του Tauri API global
vi.mock('@tauri-apps/api/core', () => ({
  invoke: (...args: any[]) => mockInvoke(...args),
}));

import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
afterEach(() => {
  cleanup();
});
