import "@testing-library/jest-dom/vitest";

globalThis.ResizeObserver =
  globalThis.ResizeObserver ||
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };

Object.defineProperty(window, "matchMedia", {
  writable: true,
  configurable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {
      return false;
    },
  }),
});

globalThis.fetch = async () =>
  new Response(JSON.stringify({ ok: true, hold: null }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
