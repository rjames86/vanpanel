import { afterEach, describe, expect, it, vi } from "vitest";
import "../src/cards/power-flow";
import { PREFIX } from "../src/name";
import { mockHass, mount } from "./helpers";

const cfg: any = { type: "x", sources: [{ entity: "sensor.solar", name: "Solar", icon: "mdi:solar-panel" }, { entity: "sensor.shore", name: "Shore" }], battery: { entity: "sensor.batt", soc: "sensor.soc" }, loads: [{ entity: "sensor.dc", name: "DC load" }, { entity: "sensor.ac", name: "AC load" }] };
const hass = mockHass({ "sensor.solar": "492", "sensor.shore": "0", "sensor.batt": "226", "sensor.soc": "77", "sensor.dc": "193", "sensor.ac": "unavailable" });

describe("power-flow card", () => {
  it("connector directions, dimmed idle nodes, battery label", async () => {
    const el = await mount<any>(`${PREFIX}-power-flow`, cfg, hass);
    const r = el.shadowRoot!;
    expect(r.querySelector('.flow[data-node="source-0"]')!.classList.contains("forward")).toBe(true);
    expect(r.querySelector('.flow[data-node="load-0"]')!.classList.contains("forward")).toBe(true);
    expect(r.querySelector('.flow[data-node="source-1"]')!.classList.contains("idle")).toBe(true);
    expect(r.querySelector('.flow[data-node="load-1"]')!.classList.contains("idle")).toBe(true);
    expect(r.querySelector('.node[data-node="source-1"]')!.classList.contains("dim")).toBe(true);
    expect(r.querySelector('.node[data-node="load-1"]')!.textContent).toContain("—");
    expect(r.querySelector('.node[data-node="battery"]')!.textContent).toMatch(/Charging/);
    expect(r.textContent).toContain("77");
  });

  it("shows absolute values; negative source is reverse", async () => {
    const h = mockHass({ "sensor.solar": "-30", "sensor.shore": "-0", "sensor.batt": "-80", "sensor.dc": "1", "sensor.ac": "1" });
    const el = await mount<any>(`${PREFIX}-power-flow`, cfg, h);
    const r = el.shadowRoot!;
    expect(r.querySelector('.flow[data-node="source-0"]')!.classList.contains("reverse")).toBe(true);
    expect(r.querySelector('.node[data-node="source-0"]')!.textContent).toContain("30");
    expect(r.querySelector('.node[data-node="source-0"]')!.textContent).not.toContain("-");
    expect(r.querySelector('.node[data-node="source-1"]')!.textContent).not.toContain("-");
    expect(r.querySelector('.node[data-node="battery"]')!.textContent).toMatch(/Discharging/);
  });

  it("watches all node entities and soc", async () => {
    const el = await mount<any>(`${PREFIX}-power-flow`, cfg, hass);
    expect(el.watchedEntities().sort()).toEqual(["sensor.ac", "sensor.batt", "sensor.dc", "sensor.shore", "sensor.soc", "sensor.solar"]);
  });

  it.each([[{ ...cfg, battery: undefined }, /battery/], [{ ...cfg, sources: [] }, /sources/], [{ ...cfg, loads: Array(4).fill({ entity: "sensor.dc", name: "x" }) }, /loads/]])("validates %#", (c, err) => expect(() => (document.createElement(`${PREFIX}-power-flow`) as any).setConfig(c)).toThrow(err));

  describe("animation", () => {
    let visibility: DocumentVisibilityState = "visible";
    const observers: Array<{ cb: IntersectionObserverCallback; observe: any; disconnect: any }> = [];

    const stubEnv = () => {
      visibility = "visible";
      observers.length = 0;
      vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          observe = vi.fn();
          disconnect = vi.fn();
          constructor(public cb: IntersectionObserverCallback) {
            observers.push(this as any);
          }
        },
      );
    };
    const setVisibility = (v: DocumentVisibilityState) => {
      visibility = v;
      document.dispatchEvent(new Event("visibilitychange"));
    };
    const intersect = (o: (typeof observers)[number], isIntersecting: boolean) =>
      o.cb([{ isIntersecting } as IntersectionObserverEntry], o as any);

    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
      document.body.replaceChildren();
    });

    it("animates active connectors by default and not idle ones", async () => {
      stubEnv();
      const el = await mount<any>(`${PREFIX}-power-flow`, cfg, hass);
      const r = el.shadowRoot!;
      expect(r.querySelector('.flow[data-node="source-0"]')!.classList.contains("animated")).toBe(true);
      expect(r.querySelector('.flow[data-node="source-1"]')!.classList.contains("animated")).toBe(false);
    });

    it("animate: false leaves the dashes static (no element is animated)", async () => {
      stubEnv();
      const el = await mount<any>(`${PREFIX}-power-flow`, { ...cfg, animate: false }, hass);
      const r = el.shadowRoot!;
      expect(r.querySelectorAll(".flow.forward").length).toBeGreaterThan(0);
      expect(r.querySelectorAll(".animated").length).toBe(0);
      expect(el.hasAttribute("animated")).toBe(false);
    });

    it("rejects a non-boolean animate", () => {
      const el = document.createElement(`${PREFIX}-power-flow`) as any;
      expect(() => el.setConfig({ ...cfg, animate: "no" })).toThrow(/animate/);
    });

    it("pauses while the page is hidden and resumes when visible", async () => {
      stubEnv();
      const el = await mount<any>(`${PREFIX}-power-flow`, cfg, hass);
      expect(el.hasAttribute("paused")).toBe(false);
      setVisibility("hidden");
      expect(el.hasAttribute("paused")).toBe(true);
      expect(el.hidden).toBe(false);
      setVisibility("visible");
      expect(el.hasAttribute("paused")).toBe(false);
    });

    it("starts paused when mounted on a hidden page", async () => {
      stubEnv();
      visibility = "hidden";
      const el = await mount<any>(`${PREFIX}-power-flow`, cfg, hass);
      expect(el.hasAttribute("paused")).toBe(true);
    });

    it("pauses while off-screen", async () => {
      stubEnv();
      const el = await mount<any>(`${PREFIX}-power-flow`, cfg, hass);
      expect(observers).toHaveLength(1);
      expect(observers[0]!.observe).toHaveBeenCalledWith(el);
      intersect(observers[0]!, false);
      expect(el.hasAttribute("paused")).toBe(true);
      intersect(observers[0]!, true);
      expect(el.hasAttribute("paused")).toBe(false);
      // Hidden and off-screen are independent: both must clear before resuming.
      intersect(observers[0]!, false);
      setVisibility("hidden");
      intersect(observers[0]!, true);
      expect(el.hasAttribute("paused")).toBe(true);
      setVisibility("visible");
      expect(el.hasAttribute("paused")).toBe(false);
    });

    it("removes its listener and observer on disconnect, and re-adds them on reconnect", async () => {
      stubEnv();
      const add = vi.spyOn(document, "addEventListener");
      const remove = vi.spyOn(document, "removeEventListener");
      const el = await mount<any>(`${PREFIX}-power-flow`, cfg, hass);
      const added = add.mock.calls.filter(([t]) => t === "visibilitychange");
      expect(added).toHaveLength(1);
      el.remove();
      const removed = remove.mock.calls.filter(([t]) => t === "visibilitychange");
      expect(removed).toHaveLength(1);
      expect(removed[0]![1]).toBe(added[0]![1]);
      expect(observers[0]!.disconnect).toHaveBeenCalledTimes(1);
      // A detached card ignores visibility changes.
      setVisibility("hidden");
      expect(el.hasAttribute("paused")).toBe(false);
      setVisibility("visible");
      document.body.appendChild(el);
      expect(observers).toHaveLength(2);
      el.remove();
      expect(observers[1]!.disconnect).toHaveBeenCalledTimes(1);
      expect(add.mock.calls.filter(([t]) => t === "visibilitychange")).toHaveLength(2);
      expect(remove.mock.calls.filter(([t]) => t === "visibilitychange")).toHaveLength(2);
    });

    it("works without IntersectionObserver", async () => {
      stubEnv();
      vi.stubGlobal("IntersectionObserver", undefined);
      const el = await mount<any>(`${PREFIX}-power-flow`, cfg, hass);
      setVisibility("hidden");
      expect(el.hasAttribute("paused")).toBe(true);
      el.remove();
    });
  });
});
