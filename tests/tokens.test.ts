import { expect, it } from "vitest";
import { accentColor, tokens } from "../src/styles/tokens";
import { PREFIX } from "../src/name";

it.each([["green","var(--vu-green)"],["blue","var(--vu-blue)"],["amber","var(--vu-amber)"],["red","var(--vu-red)"],["grey","var(--vu-grey)"],["#ff00aa","#ff00aa"],[undefined,"var(--vu-theme-accent)"]])("accentColor(%s)", (a, out) => expect(accentColor(a as any)).toBe(out));
it("tokens are overridable via --vanpanel-*", () => expect(tokens.cssText).toContain("--vu-bg: var(--vanpanel-bg, #0e1420)"));

it.each([
  ["bg", "#0e1420"], ["surface", "#1a2232"], ["surface-raised", "#222b3d"],
  ["green", "#5cc56b"], ["blue", "#4fa3f7"], ["amber", "#f0b429"], ["red", "#e5534b"], ["grey", "#9aa5b8"],
])("palette default %s is %s", (name, hex) => {
  expect(tokens.cssText).toContain(`--vu-${name}: var(--${PREFIX}-${name}, ${hex})`);
});

it("cards fill the grid cell Home Assistant gives them", () => {
  expect(tokens.cssText).toMatch(/display:\s*block/);
  expect(tokens.cssText).toMatch(/height:\s*100%/);
});
