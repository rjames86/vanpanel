import { describe, expect, it } from "vitest";
import { readEntity } from "../src/ha/format";
import { mockHass } from "./helpers";

const hass = mockHass({
  "sensor.amps": { state: "17.14", attributes: { unit_of_measurement: "A", friendly_name: "Battery Current" } },
  "sensor.volts": { state: "13.2", attributes: { unit_of_measurement: "V" } },
  "sensor.off": "unavailable",
  "sensor.unk": "unknown",
  "switch.dc1": "on",
  "sensor.text": "charging",
  "sensor.attr": { state: "1", attributes: { yield_today: 1.91 } },
});

describe("readEntity", () => {
  it("formats numbers with unit and name", () => {
    expect(readEntity(hass, "sensor.amps")).toMatchObject({ available: true, value: "17.1", unit: "A", num: 17.14, name: "Battery Current" });
  });
  it("fixed decimals", () => expect(readEntity(hass, "sensor.volts", { decimals: 2 }).value).toBe("13.20"));
  it("unit override", () => expect(readEntity(hass, "sensor.amps", { unit: "AMPS" }).unit).toBe("AMPS"));
  it.each(["sensor.off", "sensor.unk", "sensor.missing", undefined])("unavailable %s", (id) => {
    expect(readEntity(hass, id as any)).toMatchObject({ available: false, value: "—", num: null });
  });
  it("non-numeric uses formatEntityState", () => expect(readEntity(hass, "switch.dc1")).toMatchObject({ value: "On", num: null, unit: "" }));
  it("reads attributes", () => expect(readEntity(hass, "sensor.attr", { attribute: "yield_today" }).value).toBe("1.9"));
  it("uses the user's locale", () => {
    const de = mockHass({ "sensor.amps": "17.14" }, { locale: { language: "de" } });
    expect(readEntity(de, "sensor.amps").value).toBe("17,1");
  });
  it("falls back to entity id as name", () => expect(readEntity(hass, "sensor.volts").name).toBe("sensor.volts"));
});
