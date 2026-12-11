import '@testing-library/jest-dom/vitest';
import { beforeEach } from 'vitest';
import { resetSyntheticDb } from '@/services/p0/syntheticStore';

beforeEach(() => {
  window.localStorage.clear();
  resetSyntheticDb();
});
