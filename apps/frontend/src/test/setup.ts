import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, beforeEach, vi } from 'vitest';
import i18next from '@/i18n';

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
afterEach(() => {
  cleanup();
  // Toasts live outside React, so one test could otherwise see the message of another.
  toast.dismiss();
});
