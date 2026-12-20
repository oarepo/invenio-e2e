import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { anonymous } from "../../fixtures/auth";

/**
 * Runs a set of tests for the login page.
 * @param test The InvenioTest instance to use for the tests.
 */
export function loginTests(test: InvenioTest) {
  test.describe("Login Tests", { tag: "@readonly" }, () => {
    // these tests exercise the real UI login, so start without a stored session
    test.use({ storageState: anonymous });

    test("Login user", async ({ homePage }) => {
      // Open the login page
      await homePage.openPage();
      const loggedInHomePage = await homePage.login();
      expect(loggedInHomePage).toBe(homePage);
    });

    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- requesting the fixture logs in
    test("Logged in fixture works", async ({ defaultUserLoggedIn, loginService }) => {
      expect(await loginService.isUserLoggedIn()).toBeTruthy();
    });
  });
}
