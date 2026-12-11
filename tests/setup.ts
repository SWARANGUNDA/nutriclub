import '@testing-library/jest-dom/vitest';
import { beforeEach } from 'vitest';
import { resetSyntheticDb } from '@/services/p0/syntheticStore';
import { resetP1Store } from '@/services/p1/p1SyntheticData';
import { resetP3Store } from '@/services/p3/p3Service';
import { resetP4Store } from '@/services/p4/p4Service';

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
  resetP3Store();
  resetP4Store();
});
