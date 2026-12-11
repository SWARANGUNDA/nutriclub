import '@testing-library/jest-dom/vitest';
import { beforeEach } from 'vitest';
import { resetSyntheticDb } from '@/services/p0/syntheticStore';
import { resetP1Store } from '@/services/p1/p1SyntheticData';

class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (typeof window !== 'undefined' && !window.ResizeObserver) {
  window.ResizeObserver = MockResizeObserver;
}

beforeEach(() => {
  window.localStorage.clear();
  resetSyntheticDb();
  resetP1Store();
});
