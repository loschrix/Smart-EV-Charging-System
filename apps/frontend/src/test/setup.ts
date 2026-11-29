import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import i18next from '@/i18n';

// Pages load lazily, which takes longer than the default second on a busy machine.
configure({ asyncUtilTimeout: 5000 });

beforeEach(async () => {
  localStorage.clear();
  await i18next.changeLanguage('en');
  // jsdom has no layout, so the browser APIs of charts and the calendar are stubbed.
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn() }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

// Not automatic, because Vitest runs without global test functions here.
afterEach(cleanup);
