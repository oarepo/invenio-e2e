import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { authFile } from "../../fixtures/auth";

export function administrationPageTests(test: InvenioTest) {
  test.describe("Administration Page Tests", () => {
    // run as admin; one by one, because afterEach deletes all banners
    test.use({ storageState: authFile("admin") });
    test.describe.configure({ mode: "default" });

    test.afterEach(async ({ administrationPage, homePage, services }) => {
      await homePage.openPage();
      if (await services.login.isUserLoggedIn()) {
        // Clean up any banners that might have been created during the tests
        await administrationPage.openPage();
        await administrationPage.navigateToBannersSection();
        await administrationPage.deleteAllBanners();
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
