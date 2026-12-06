import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';

// matchMedia stub (tema)
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

// navigator.onLine padrão em testes
if (typeof navigator.onLine === 'undefined') {
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true });
}
