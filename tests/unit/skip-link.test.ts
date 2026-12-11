import { beforeEach, describe, expect, it, vi } from "vitest";

type Handler = (event: { currentTarget: { getAttribute: (n: string) => string | null } }) => void;

function setup(href: string) {
  let handler: Handler | undefined;
  const target = {
    setAttribute: vi.fn(),
    removeAttribute: vi.fn(),
    addEventListener: vi.fn(),
    focus: vi.fn(),
  };
  const getElementById = vi.fn((id: string) => (id === "main" ? target : null));
  vi.stubGlobal("document", {
    querySelector: () => ({
      addEventListener: (_: string, h: Handler) => {
        handler = h;
      },
    }),
    getElementById,
  });
  return {
    target,
    getElementById,
    click: () => handler?.({ currentTarget: { getAttribute: () => href } }),
    load: async () => {
      vi.resetModules();
      await import("../../src/scripts/skip-link");
    },
  };
}

describe("skip link", () => {
  beforeEach(() => vi.unstubAllGlobals());

  it("focuses the target for a valid href", async () => {
    const s = setup("#main");
    await s.load();
    s.click();
    expect(s.target.setAttribute).toHaveBeenCalledWith("tabindex", "-1");
    expect(s.target.focus).toHaveBeenCalledTimes(1);
  });

  it("ignores a malformed escape without throwing or focusing", async () => {
    const s = setup("#%E0%A4%A");
    await s.load();
    expect(() => s.click()).not.toThrow();
    expect(s.getElementById).not.toHaveBeenCalled();
    expect(s.target.focus).not.toHaveBeenCalled();
  });
});
