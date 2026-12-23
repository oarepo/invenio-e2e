import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { currentModel } from "../../fixtures/model";
import { createRecord, deleteRecord } from "../../fixtures/seed";

/**
 * Error pages: not found, the login redirect and the permission page of a restricted
 * record, and the tombstone of a deleted record.
 * @param test The InvenioTest instance to use for the tests.
 */
export function errorPagesTests(test: InvenioTest) {
  test.describe("Error pages", () => {
    test("Not found", { tag: "@readonly" }, async ({ loginAs, page, locators }) => {
      await loginAs("anonymous");
      for (const url of [
        `${currentModel().uiBaseUrl}/records/e2e00-00000`,
        "/communities/e2e-no-such-community",
        "/e2e-no-such-page",
      ]) {
        const response = await page.goto(url);
        expect(response?.status(), url).toBe(404);
        await expect(page.locator(locators.global.errorHeading), url).toBeVisible();
      }
    });

    //-----------------------------------------------------------------------------------

    test("Restricted record: login redirect and permission page", async ({
      api,
      loginAs,
      loginPage,
      locators,
      page,
      recordDetailPage,
      users,
    }) => {
      const record = await createRecord(api, { access: "restricted" });
      const path = `${currentModel().uiBaseUrl}/records/${record.id}`;

      // anonymous: the login page, which returns to the record after the owner logs in
      await loginAs("anonymous");
      await page.goto(path);
      await expect(page).toHaveURL(
        (url) => url.pathname === "/login/" && url.searchParams.get("next") === path
      );
      await loginPage.loginUser(
        users.user.email,
        users.user.password,
        recordDetailPage
      );
      await expect(page).toHaveURL((url) => url.pathname === path);
      await expect(page.locator(locators.recordDetailPage.recordTitle)).toHaveText(
        record.title
      );

      // logged in without access: the permission page
      await loginAs("depositor");
      const response = await page.goto(path);
      expect(response?.status()).toBe(403);
      await expect(page.locator(locators.global.errorHeading)).toBeVisible();
    });

    //-----------------------------------------------------------------------------------

    test("Tombstone of a deleted record", async ({
      api,
      apiAs,
      loginAs,
      locators,
      page,
    }) => {
      const record = await createRecord(api);
      const note = `E2E removal ${Date.now()}`;
      await deleteRecord(await apiAs("admin"), record.id, note);

      // anyone sees the tombstone (it is visible) with the removal note
      await loginAs("anonymous");
      const response = await page.goto(
        `${currentModel().uiBaseUrl}/records/${record.id}`
      );
      expect(response?.status()).toBe(410);
      await expect(page.locator(locators.recordDetailPage.tombstone)).toContainText(
        note
      );
    });
  });
}
