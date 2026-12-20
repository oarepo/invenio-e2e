import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { authFile } from "../../fixtures/auth";

export function administrationPageTests(test: InvenioTest) {
  test.describe("Administration Page Tests", () => {
    test.use({ storageState: authFile("admin") });

    // the banner created by the current test; other workers run the other tests of
    // this group in parallel, so remove only this one (through the REST API)
    let bannerMessage: string | undefined;
    test.afterEach(async ({ apiAs }) => {
      if (!bannerMessage) return;
      const api = await apiAs("admin");
      const res = await api.get("/api/banners/?size=100");
      const { hits } = (await res.json()) as {
        hits: { hits: { id: number; message: string }[] };
      };
      // the message is stored as HTML ("<p>E2E banner …</p>")
      for (const banner of hits.hits.filter((b) =>
        b.message.includes(bannerMessage!)
      )) {
        await api.delete(`/api/banners/${banner.id}`);
      }
      bannerMessage = undefined;
    });

    test(
      "Access Administration page as admin",
      { tag: "@readonly" },
      async ({ administrationPage }) => {
        await administrationPage.openPage();
      }
    );

    test(
      "Accessing Administration page as anonym should fail",
      { tag: "@readonly" },
      async ({ loginAs, page, locators }) => {
        await loginAs("anonymous");
        // Try to access administration page as anonymous user
        const response = await page.goto("/administration");
        expect(response?.status()).toBe(403);
        await expect(
          page.locator(locators.global.permisionRequiredMessage)
        ).toBeVisible();
      }
    );

    test("Create a new banner and validate it appears in the list and on site", async ({
      administrationPage,
    }) => {
      bannerMessage = `E2E banner ${Date.now()}-${test.info().parallelIndex}`;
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
