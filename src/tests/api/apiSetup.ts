import fs from "fs";
import path from "path";

import { ROLES, workerUser } from "../../../scripts/users";
import { appConfig, testConfig } from "../../config";
import { test as setup } from "../../fixtures";
import { TestUser, adminUser, anonymous, apiUser, authFile } from "../../fixtures/auth";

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
