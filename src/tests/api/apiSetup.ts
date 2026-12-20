import fs from "fs";

import { expect } from "@playwright/test";
import type { Cookie } from "@playwright/test";

import { test as setup } from "../../fixtures";
import { AuthUser, authFile, authUsers } from "../../fixtures/auth";
import { LoginPage } from "../../pages";

/**
 * Registers the authentication setup needed before running API tests.
 *
 * The helper signs in through the UI once, stores the resulting authenticated
 * Playwright storage state, and makes it available to subsequent API tests.
 * @param username Login email for authentication in the tested application.
 * @param password Login password for authentication in the tested application.
 * @param authFilePath Absolute path where the authenticated storage
 * state should be saved. Defaults to `playwright/.auth/{user|admin}.json` inside the project.
 */
export function authenticateUserForApiTesting(
  username: string,
  password: string,
  authFilePath: string
) {
  setup(
    `Authenticate as ${username} for API Testing`,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async ({ loginPage, homePage, page }) => {
      await homePage.openPage();
      const loggedInHomePage = await homePage.login({ username, password });
      expect(loggedInHomePage).toBe(homePage);
      // End of authentication steps.

      // Save the authenticated context
      await page.context().storageState({ path: authFilePath });
    }
  );
}

/**
 * Registers the cleanup steps after running API tests.
 *
 * The helper logs out through the UI to invalidate the session and deletes the
 * authenticated storage state file created for API tests.
 * @param username Login email for which the cleanup will be performed.
 * @param authFilePath Absolute path where the authenticated storage state is saved.
 */
export function apiTestingCleanup(username: string, authFilePath: string) {
  setup(
    `Logout and cleanup auth file for user ${username}`,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async ({ page, availablePages, expect, locators, services, homePage }) => {
      const storageState = JSON.parse(fs.readFileSync(authFilePath, "utf-8")) as {
        cookies: Cookie[];
      };
      await page.context().clearCookies();
      await page.context().addCookies(storageState.cookies);

      await page.goto("/");
      const loginPage = new LoginPage({
        availablePages,
        services,
        expect,
        locators,
        page,
      });
      await loginPage.logout();

      // Delete the auth file after tests
      if (fs.existsSync(authFilePath)) {
        fs.unlinkSync(authFilePath);
      }
    }
  );
}

/**
 * Registers setup tests that log in every user once and store its session.
 * Call it from a `*.setup.ts` file of a setup project.
 * @param users Users to log in (all by default).
 */
export function authenticateUsers(users = Object.keys(authUsers) as AuthUser[]) {
  for (const user of users) {
    const { email, password } = authUsers[user];
    authenticateUserForApiTesting(email, password, authFile(user));
  }
}

/**
 * Registers teardown tests that log every user out and delete the stored sessions.
 * Call it from a `*.teardown.ts` file of the teardown project.
 * @param users Users to log out (all by default).
 */
export function cleanupUsers(users = Object.keys(authUsers) as AuthUser[]) {
  for (const user of users) {
    apiTestingCleanup(authUsers[user].email, authFile(user));
  }
}
