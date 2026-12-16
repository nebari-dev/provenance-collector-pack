/**
 * Accepted serious/critical axe violations. Keep this list as short as possible.
 *
 * Each entry exempts one rule on matching elements, never a whole rule or page.
 * Comment every entry with why it is accepted.
 */
export const A11Y_ALLOWLIST: {
  /** axe rule id, e.g. "color-contrast". */
  rule: string;
  /** Text that must appear in the violating element's axe selector. */
  target: string;
}[] = [
  // Base UI brackets open popups with focusable, aria-hidden sentinel spans.
  // They never keep focus: each one immediately forwards it into or out of the
  // popup, which is how the library manages Tab order. Not fixable from here.
  { rule: "aria-hidden-focus", target: "data-base-ui-focus-guard" },
];
