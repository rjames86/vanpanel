import { expect, it } from "vitest";
import { accentColor, tokens } from "../src/styles/tokens";

it.each([["green","var(--vu-green)"],["blue","var(--vu-blue)"],["amber","var(--vu-amber)"],["red","var(--vu-red)"],["grey","var(--vu-grey)"],["#ff00aa","#ff00aa"],[undefined,"var(--vu-green)"]])("accentColor(%s)", (a, out) => expect(accentColor(a as any)).toBe(out));
it("tokens are overridable via --van-ui-*", () => expect(tokens.cssText).toContain("--vu-bg: var(--van-ui-bg, #0e1420)"));
