import { describe, expect, it, vi } from "vitest";
import { PREFIX } from "../src/name";

describe("bundle entry", () => {
  it("registers all ten cards and prints the banner once", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const mod = await import("../src/index");
    for (const c of ["header", "panel", "stat", "ring", "list", "toggle", "tank", "power-flow", "history", "banner"]) {
      expect(customElements.get(`${PREFIX}-${c}`)).toBeDefined();
      expect((window as any).customCards.some((x: any) => x.type === `${PREFIX}-${c}`)).toBe(true);
    }
    expect(mod.VERSION).toBeDefined();
    expect(info).toHaveBeenCalledTimes(1);
    expect(info.mock.calls[0][0]).toContain(PREFIX.toUpperCase());
    info.mockRestore();
  });
});
