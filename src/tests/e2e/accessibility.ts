import { InvenioTest } from "../../fixtures";
import { checkAccessibility } from "../../fixtures/accessibility";
import { createRecord } from "../../fixtures/seed";

/**
 * Accessibility (axe, WCAG 2.1 A and AA) of the main pages: every violation is reported
 * as a warning; the tests fail on them only with `E2E_A11Y_FAIL=1`.
 * @param test The test object, with the repository's fixtures.
 */
export function accessibilityTests(test: InvenioTest) {
  test.describe("Accessibility", () => {
    test("Home page", { tag: "@readonly" }, async ({ homePage, page }, testInfo) => {
      await homePage.openPage();
      await checkAccessibility(page, testInfo);
    });

    test("Login page", { tag: "@readonly" }, async ({ loginAs, page }, testInfo) => {
      await loginAs("anonymous");
      await page.goto("/login/");
      await checkAccessibility(page, testInfo);
    });

    test("Search page", { tag: "@readonly" }, async ({ homePage, page }, testInfo) => {
      await homePage.openPage();
      await homePage.submitSearch();
      await checkAccessibility(page, testInfo);
    });

    test("Communities page", { tag: "@readonly" }, async ({ page }, testInfo) => {
      await page.goto("/communities");
      await checkAccessibility(page, testInfo);
    });

    test(
      "Community page",
      { tag: "@readonly" },
      async ({ communityData, communityDetailPage, page }, testInfo) => {
        await communityDetailPage.openPage(communityData.public.identifier);
        await checkAccessibility(page, testInfo);
      }
    );

    test("Record page", async ({ api, page, recordDetailPage }, testInfo) => {
      const record = await createRecord(api);
      await recordDetailPage.openPage(record.id);
      await checkAccessibility(page, testInfo);
    });

    test("Deposit form", async ({ depositPage, page }, testInfo) => {
      await depositPage.openNewUpload();
      await checkAccessibility(page, testInfo);
    });

    for (const tab of ["uploads", "communities", "requests"] as const)
      test(
        `Dashboard - ${tab}`,
        { tag: "@readonly" },
        async ({ myDashboardPage, page }, testInfo) => {
          await myDashboardPage.openTab(tab);
          await checkAccessibility(page, testInfo);
        }
      );
  });
}
