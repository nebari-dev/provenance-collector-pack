import { test as base } from "@playwright/test";
// Type-only: brings the window.__PW_E2E_AUTH__ declaration into scope.
import type {} from "@/auth/keycloak";
import { mockApi as installMockApi } from "./mock-api";

export interface E2EOptions {
  /** Answer /api from e2e/fixtures. Off for the `live` project. */
  mockApi: boolean;
}

/**
 * Every test starts with a fake signed-in session, so the app skips Keycloak,
 * and with the API mocked when the project asks for it.
 */
export const test = base.extend<E2EOptions>({
  mockApi: [true, { option: true }],
  page: async ({ page, mockApi }, use) => {
    await page.addInitScript(() => {
      window.__PW_E2E_AUTH__ = {
        authenticated: true,
        token: "e2e-token",
        idTokenParsed: {
          name: "E2E User",
          email: "e2e@example.com",
          preferred_username: "e2e",
        },
      };
    });
    if (mockApi) await installMockApi(page);
    await use(page);
  },
});

export { expect } from "@playwright/test";
