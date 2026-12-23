import fs from "fs";

import { expect } from "@playwright/test";

import { ROLES, workerUser } from "../../../scripts/users";
import { appConfig } from "../../config";
import { test as setup } from "../../fixtures";
import { TestUser, adminUser, anonymous, authFile } from "../../fixtures/auth";
import { Model, defaultModel } from "../../fixtures/model";
import {
  FIXTURE_RECORD,
  FIXTURE_SEARCH_RECORDS,
  FIXTURE_SEARCH_WORD,
} from "../../fixtures/seed";

/**
 * Everyone the tests log in as: the admin and, for each
 * Playwright worker of this run, its own set of users (see scripts/users.js).
 * @param workers Number of workers of the run (`testInfo.config.workers`).
 * @returns Users with the path of their stored session.
 */
function allUsers(workers: number): [TestUser, string, string][] {
  const users: [TestUser, string, string][] = [[adminUser, authFile("admin"), "admin"]];
  for (let index = 0; index < workers; index++) {
    for (const role of ROLES)
      users.push([workerUser(role, index), authFile(role, index), role]);
  }
  return users;
}

/**
 * Registers a setup test that logs in every user once (through the REST API, which
 * takes milliseconds instead of a UI login) and stores its session. It also checks
 * that no `depositor` is a member of a community (see scripts/users.js).
 * Call it from a `*.setup.ts` file of a setup project.
 */
export function authenticateUsers() {
  setup(
    "Log in the test users",
    { tag: "@readonly" },
    async ({ playwright }, testInfo) => {
      await Promise.all(
        allUsers(testInfo.config.workers).map(async ([user, file, role]) => {
          const api = await playwright.request.newContext({
            baseURL: appConfig.baseURL,
            ignoreHTTPSErrors: true,
            extraHTTPHeaders: { Referer: appConfig.baseURL },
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
                "`pnpm exec invenio-e2e-prepare-fixtures` in the README."
            );
          }
          if (role === "depositor") {
            const communities = (await (
              await api.get("/api/user/communities", { params: { size: 1 } })
            ).json()) as { hits: { total: number } };
            expect(
              communities.hits.total,
              `${user.email} must not be a member of any community: the tests that ` +
                "start new uploads rely on it. A test made it a member (use another " +
                "user for community tests); remove the memberships or set up again."
            ).toBe(0);
          }
          await api.storageState({ path: file });
          await api.dispose();
        })
      );
    }
  );
}

/**
 * Registers a setup test that fails at once, with instructions, when the read-only
 * data of the app_data fixtures (README step 5) is missing, instead of letting the
 * tests that use it fail one by one. Celery creates the data after
 * `invenio-cli services setup`, so it waits for it up to 30 s.
 * Call it from a `*.setup.ts` file of a setup project.
 * @param model The model of the fixture records (the default model, or the first of a
 * multi-model repository).
 */
export function checkFixtures(model: Model = defaultModel) {
  setup(
    "Check the app_data fixtures",
    { tag: "@readonly" },
    async ({ playwright, communityData }) => {
      const api = await playwright.request.newContext({
        baseURL: appConfig.baseURL,
        ignoreHTTPSErrors: true,
        storageState: anonymous,
      });
      // the restricted community is hidden from anonymous users: 403 means it exists
      const communities = [
        communityData.public.identifier,
        communityData.review.identifier,
        communityData.restricted.identifier,
      ];
      const missing = async () => {
        const found = await Promise.all([
          ...communities.map((slug) =>
            api
              .get(`/api/communities/${slug}`)
              .then((r) => r.ok() || r.status() === 403)
          ),
          api
            .get(model.apiBaseUrl, {
              params: { q: `metadata.title:"${FIXTURE_RECORD}"` },
            })
            .then(
              async (r) =>
                r.ok() &&
                ((await r.json()) as { hits: { total: number } }).hits.total > 0
            ),
          api
            .get(model.apiBaseUrl, { params: { q: FIXTURE_SEARCH_WORD } })
            .then(
              async (r) =>
                r.ok() &&
                ((await r.json()) as { hits: { total: number } }).hits.total ===
                  FIXTURE_SEARCH_RECORDS
            ),
        ]);
        return [
          ...communities.map((slug) => `community "${slug}"`),
          `record "${FIXTURE_RECORD}"`,
          `${FIXTURE_SEARCH_RECORDS} records "${FIXTURE_SEARCH_WORD}" (search tests)`,
        ].filter((_, i) => !found[i]);
      };
      await expect
        .poll(missing, {
          timeout: 30_000,
          message:
            "The app_data fixtures are not loaded: run `pnpm exec invenio-e2e-prepare-fixtures` " +
            "and `invenio-cli services setup` (README steps 5 and 6), with the Celery " +
            "worker running (`pnpm exec invenio-e2e-run-server`); records added to the " +
            "fixtures later: README step 5. Missing: see Received.",
        })
        .toEqual([]);
      await api.dispose();
    }
  );
}

/**
 * Registers a teardown test that logs every user out and deletes the stored sessions.
 * Call it from a `*.teardown.ts` file of the teardown project.
 */
export function cleanupUsers() {
  setup(
    "Log out the test users",
    { tag: "@readonly" },
    async ({ createApiContext }, testInfo) => {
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
    }
  );
}
