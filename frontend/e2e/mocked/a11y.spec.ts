import type { Page } from "@playwright/test";
import { THEME_STORAGE_KEY } from "../../src/lib/theme";
import { expectNoA11yViolations } from "../support/a11y";
import { mockEmptyReports, mockMe, mockReportsError } from "../support/mock-api";
import { expect, test } from "../support/test";

/** Each major UI state, and how to get to it. */
const STATES: { name: string; open: (page: Page) => Promise<void> }[] = [
  {
    name: "initial load",
    open: async (page) => {
      // An admin sees every control, including Run Scan.
      await mockMe(page, { authEnabled: true, canRunScan: true });
      await page.goto("/");
      await expect(page.getByRole("table")).toHaveCount(2);
      await expect(page.getByTestId("run-scan")).toBeVisible();
    },
  },
  {
    name: "drawer open",
    open: async (page) => {
      await page.goto("/");
      await page.getByText("nginx:1.27.0").click();
      await expect(page.getByRole("dialog", { name: "Image details" })).toBeVisible();
    },
  },
  {
    name: "filtered table",
    open: async (page) => {
      await page.goto("/");
      await page.getByTestId("stat-verified").click();
      await expect(page.getByTestId("images-match")).toBeVisible();
    },
  },
  {
    name: "empty",
    open: async (page) => {
      await mockEmptyReports(page);
      await page.goto("/");
      await expect(page.getByText("No reports yet.")).toBeVisible();
    },
  },
  {
    name: "load error",
    open: async (page) => {
      await mockReportsError(page);
      await page.goto("/");
      await expect(page.getByText("Failed to load reports")).toBeVisible();
    },
  },
  {
    name: "account menu open",
    open: async (page) => {
      await page.goto("/");
      await page.getByRole("button", { name: "account menu" }).click();
      await expect(page.getByRole("menu")).toBeVisible();
    },
  },
];

for (const theme of ["light", "dark"] as const) {
  test.describe(`axe, ${theme} mode`, () => {
    test.beforeEach(async ({ page }) => {
      // useThemePreference reads this key and toggles .dark on <html>.
      await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [
        THEME_STORAGE_KEY,
        theme,
      ] as const);
    });

    for (const state of STATES) {
      test(state.name, async ({ page }) => {
        await state.open(page);
        await expect(page.locator("html.dark")).toHaveCount(theme === "dark" ? 1 : 0);
        await expectNoA11yViolations(page, `${state.name} (${theme})`);
      });
    }
  });
}

test.describe("keyboard", () => {
  test("every interactive control is reachable by Tab", async ({ page }) => {
    await mockMe(page, { authEnabled: true, canRunScan: true });
    await page.goto("/");
    await expect(page.getByTestId("run-scan")).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(2);

    // Number every enabled, visible control, then Tab through the page and
    // check that each number received focus.
    const controls = await page.evaluate(() => {
      const selector =
        "a[href], button, input, select, textarea, [role=button], [role=combobox], [role=link]";
      return [...document.querySelectorAll<HTMLElement>(selector)]
        .filter((el) => el.checkVisibility() && !el.matches(":disabled, [aria-hidden=true]"))
        .map((el, i) => {
          el.dataset.e2eControl = String(i);
          return `${i}: ${el.getAttribute("aria-label") ?? el.textContent?.trim()}`;
        });
    });
    expect(controls.length).toBeGreaterThan(0);

    const reached = new Set<string>();
    for (let i = 0; i < controls.length + 10; i++) {
      await page.keyboard.press("Tab");
      const id = await page.evaluate(
        () => (document.activeElement as HTMLElement | null)?.dataset.e2eControl,
      );
      if (id !== undefined) reached.add(id);
    }
    expect(controls.filter((c) => !reached.has(c.split(":")[0]))).toEqual([]);
  });

  test("the drawer opens, traps focus, and returns it to the trigger", async ({ page }) => {
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "nginx:1.27.0" });
    const drawer = page.getByRole("dialog", { name: "Image details" });
    const focusInDrawer = () => drawer.evaluate((el) => el.contains(document.activeElement));

    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(drawer).toBeVisible();
    await expect.poll(focusInDrawer, "focus moves into the drawer").toBe(true);

    for (const key of ["Tab", "Tab", "Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab"]) {
      await page.keyboard.press(key);
      await expect.poll(focusInDrawer, `focus stays in the drawer after ${key}`).toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("a mouse-opened drawer also returns focus to its row", async ({ page }) => {
    await page.goto("/");
    const row = page.getByRole("row").filter({ hasText: "nginx:1.27.0" });
    await row.getByText("Verified").click();
    const drawer = page.getByRole("dialog", { name: "Image details" });
    await drawer.getByRole("button", { name: "Close" }).click();
    await expect(drawer).toBeHidden();
    await expect(row.getByRole("button")).toBeFocused();
  });
});
