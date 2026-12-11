import { afterEach, describe, expect, it, vi } from "vitest";
import { initStopInView } from "../../src/components/StopScene/in-view";

type Cb = (entries: { target: FakeEl; isIntersecting: boolean }[]) => void;

class FakeEl {
  attrs = new Set<string>();
  toggleAttribute(name: string, force?: boolean): boolean {
    const on = force ?? !this.attrs.has(name);
    if (on) this.attrs.add(name);
    else this.attrs.delete(name);
    return on;
  }
}

function fakeRoot(els: FakeEl[]): ParentNode {
  return {
    querySelectorAll: (sel: string) => (sel === ".stop-scene" ? els : []),
  } as unknown as ParentNode;
}

afterEach(() => vi.unstubAllGlobals());

describe("in-view (stop idle loops)", () => {
  it("toggles data-in-view as stops enter and leave the viewport", () => {
    let cb: Cb = () => {};
    const observed: FakeEl[] = [];
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(c: Cb) {
          cb = c;
        }
        observe(el: FakeEl) {
          observed.push(el);
        }
      },
    );
    const a = new FakeEl();
    const b = new FakeEl();
    initStopInView(fakeRoot([a, b]));
    expect(observed).toEqual([a, b]);
    cb([{ target: a, isIntersecting: true }]);
    expect(a.attrs.has("data-in-view")).toBe(true);
    expect(b.attrs.has("data-in-view")).toBe(false);
    cb([{ target: a, isIntersecting: false }]);
    expect(a.attrs.has("data-in-view")).toBe(false);
  });

  it("stays paused (attribute absent) without IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const a = new FakeEl();
    expect(initStopInView(fakeRoot([a]))).toBeNull();
    expect(a.attrs.has("data-in-view")).toBe(false);
  });
});
