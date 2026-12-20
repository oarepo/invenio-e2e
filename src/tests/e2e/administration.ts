import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { authFile } from "../../fixtures/auth";

export function administrationPageTests(test: InvenioTest) {
  test.describe("Administration Page Tests", () => {
    test.use({ storageState: authFile("admin") });

    // remove the banners created by these tests (through the REST API - fast and robust)
    test.afterEach(async ({ apiAs }) => {
      const api = await apiAs("admin");
      const res = await api.get("/api/banners/?size=100");
      const { hits } = (await res.json()) as {
        hits: { hits: { id: number; message: string }[] };
      };
      for (const banner of hits.hits.filter((b) =>
        // the message is stored as HTML ("<p>E2E banner …</p>")
        b.message.includes("E2E banner")
      )) {
        await api.delete(`/api/banners/${banner.id}`);
      }
    });

    test("Access Administration page as admin", async ({ administrationPage }) => {
      await administrationPage.openPage();
    });

    test("Accessing Administration page as anonym should fail", async ({
      loginAs,
      page,
      locators,
    }) => {
      await loginAs("anonymous");
      // Try to access administration page as anonymous user
      await page.goto("/administration");
      await page.waitForLoadState("networkidle");
      await expect(
        page.locator(locators.global.permisionRequiredMessage)
      ).toBeVisible();
    });

    test("Create a new banner and validate it appears in the list and on site", async ({
      administrationPage,
    }) => {
      const bannerMessage = `E2E banner ${Date.now()}`;
      const bannerUrlPath = "/search";

      await administrationPage.openPage();
      await administrationPage.navigateToBannersSection();
      await administrationPage.navigateToBannersCreation();
      await administrationPage.fillBannerMessage(bannerMessage);
      await administrationPage.fillBannerUrlPath(bannerUrlPath);
      await administrationPage.clickSubmitCreateBanner();
      await administrationPage.waitForSubmission();

      await administrationPage.validateBannerIsPresent(bannerMessage);
      await administrationPage.validateBannerPresentOnSite(
        bannerMessage,
        bannerUrlPath
      );
    });
  });
}
