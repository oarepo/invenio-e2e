import fs from "fs";
import path from "path";

import { expect } from "@playwright/test";
import type { Cookie } from "@playwright/test";

import { ROLES, workerUser } from "../../../scripts/users";
import { appConfig, testConfig } from "../../config";
import { test as setup } from "../../fixtures";
import { TestUser, adminUser, anonymous, apiUser, authFile } from "../../fixtures/auth";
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
 * Everyone the tests log in as: the API tests' user, the admin and, for each
 * Playwright worker of this run, its own set of users (see scripts/users.js).
 * @param workers Number of workers of the run (`testInfo.config.workers`).
 * @returns Users with the path of their stored session.
 */
function allUsers(workers: number): [TestUser, string][] {
  const users: [TestUser, string][] = [
    [apiUser, path.resolve(appConfig.e2eRootPath, appConfig.authUserFilePath)],
    [adminUser, authFile("admin")],
  ];
  for (let index = 0; index < workers; index++) {
    for (const role of ROLES)
      users.push([workerUser(role, index), authFile(role, index)]);
  }
  return users;
}

/**
 * Registers a setup test that logs in every user once (through the REST API, which
 * takes milliseconds instead of a UI login) and stores its session.
 * Call it from a `*.setup.ts` file of a setup project.
 */
export function authenticateUsers() {
  setup("Log in the test users", async ({ playwright }, testInfo) => {
    await Promise.all(
      allUsers(testInfo.config.workers).map(async ([user, file]) => {
        const api = await playwright.request.newContext({
          baseURL: testConfig.baseURL,
          ignoreHTTPSErrors: true,
          extraHTTPHeaders: { Referer: testConfig.baseURL },
          // (otherwise it inherits the test's storageState: the session being created)
          storageState: anonymous,
        });
        const response = await api.post("/api/login", {
          form: { email: user.email, password: user.password },
        });
        if (!response.ok()) {
          throw new Error(
            `Login of ${user.email} failed (${response.status()}). Are the e2e users ` +
              `loaded, for ${testInfo.config.workers} workers? See ` +
              "`npx invenio-e2e-prepare-fixtures` in the README."
          );
        }
        await api.storageState({ path: file });
        await api.dispose();
      })
    );
  });
}

/**
 * Registers a teardown test that logs every user out and deletes the stored sessions.
 * Call it from a `*.teardown.ts` file of the teardown project.
 */
export function cleanupUsers() {
  setup("Log out the test users", async ({ createApiContext }, testInfo) => {
    await Promise.all(
      allUsers(testInfo.config.workers)
        .filter(([, file]) => fs.existsSync(file))
        .map(async ([, file]) => {
          const api = await createApiContext(file);
          await api.post("/api/logout");
          await api.dispose();
          fs.unlinkSync(file);
        })
    );
  });
}
