import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { A11Y_ALLOWLIST } from "../a11y-allowlist";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const FAILING_IMPACTS = ["serious", "critical"];

/** Waits out entrance animations so axe doesn't measure half-faded colors. */
async function settleAnimations(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const finite = document
      .getAnimations()
      .filter((a) => a.effect?.getComputedTiming().endTime !== Number.POSITIVE_INFINITY);
    await Promise.allSettled(finite.map((a) => a.finished));
  });
}

/**
 * Fails on any serious or critical WCAG 2.1 A/AA violation that isn't listed in
 * a11y-allowlist.ts. The full axe result is attached to the HTML report.
 */
export async function expectNoA11yViolations(page: Page, state: string): Promise<void> {
  await settleAnimations(page);
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

  await test.info().attach(`axe: ${state}`, {
    body: JSON.stringify(violations, null, 2),
    contentType: "application/json",
  });

  const failures = violations
    .filter((v) => FAILING_IMPACTS.includes(v.impact ?? ""))
    .flatMap((v) =>
      v.nodes
        .filter(
          (n) =>
            !A11Y_ALLOWLIST.some((a) => a.rule === v.id && n.target.join(" ").includes(a.target)),
        )
        .map((n) => `[${v.impact}] ${v.id}: ${n.target.join(" ")}\n    ${n.failureSummary}`),
    );

  expect(failures, `accessibility violations in state "${state}"`).toEqual([]);
}
