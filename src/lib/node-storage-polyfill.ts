// Polyfill for Node 22+ / Node 25 where globalThis.localStorage is an empty object
if (typeof window === 'undefined') {
  const noopStorage = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
    clear: () => {},
    key: () => null,
    length: 0,
  };
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      value: noopStorage,
      writable: true,
      configurable: true,
    });
  } catch {
    try {
      (globalThis as any).localStorage = noopStorage;
    } catch {}
  }

  try {
    Object.defineProperty(globalThis, 'sessionStorage', {
      value: noopStorage,
      writable: true,
      configurable: true,
    });
  } catch {
    try {
      (globalThis as any).sessionStorage = noopStorage;
    } catch {}
  }
}
