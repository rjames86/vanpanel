import { describe, expect, it } from "vitest";
// @ts-expect-error plain .mjs script without types
import { validateSshTarget, validatePort } from "../scripts/validate.mjs";

describe("validateSshTarget", () => {
  it("accepts user@host", () => {
    expect(validateSshTarget("root@homeassistant.local")).toBe(true);
    expect(validateSshTarget("root@192.168.1.5")).toBe(true);
  });
  it("rejects option-like and malformed targets", () => {
    expect(validateSshTarget("-Jx@evil")).toBe(false);
    expect(validateSshTarget("root@-oProxyCommand=x")).toBe(false);
    expect(validateSshTarget("a b@host")).toBe(false);
    expect(validateSshTarget("root@host;ls")).toBe(false);
    expect(validateSshTarget("nohost")).toBe(false);
  });
});

describe("validatePort", () => {
  it("accepts 1-65535", () => {
    expect(validatePort("22")).toBe(true);
    expect(validatePort("65535")).toBe(true);
  });
  it("rejects out of range and non-numeric", () => {
    expect(validatePort("0")).toBe(false);
    expect(validatePort("99999")).toBe(false);
    expect(validatePort("abc")).toBe(false);
  });
});
