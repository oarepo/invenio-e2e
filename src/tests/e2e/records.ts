import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { createRecord } from "../../fixtures/seed";

export function recordLandingPageTests(test: InvenioTest) {
  test.describe("Record Landing Page", () => {
    test("Versions", async ({
      api,
      myDashboardPage,
      recordDetailPage,
      depositPage,
    }) => {
      const record = await createRecord(api, { files: ["Anon.jpg"] });

      // Click the "New version" button on the record
      await recordDetailPage.openPage(record.id);
      await recordDetailPage.clickNewVersion();

      // Upload a file for the new version
      await depositPage.uploadFileAndConfirm("Anon.jpg");

      // Fill publication date with today's date
      await depositPage.fillPublicationDate();

      // Publish the new version and confirm
      await depositPage.clickPublish();
      await depositPage.confirmPublication();

      // The new version's landing page shows v2 and links to v1
      const recordTitle = await recordDetailPage.getRecordTitle();
      await expect(recordDetailPage.versionV2ActiveLabel).toBeVisible();
      await recordDetailPage.clickVersionV1();
      await expect(recordDetailPage.versionV1HeaderLabel).toBeVisible();

      // Navigate to dashboard, enable "View all versions" and find the record
      await myDashboardPage.navigateToMyDashboard();
      await myDashboardPage.clickVersionsToggle();
      await expect(myDashboardPage.recordTitle(recordTitle)).toBeVisible();
    });

    //-----------------------------------------------------------------------------------

    test(
      "Communities - Search",
      { tag: "@readonly" },
      async ({
        homePage,
        // eslint-disable-next-line @typescript-eslint/no-unused-vars -- registers the page homePage.submitSearch navigates to
        searchPage,
        communitySearchPage,
      }) => {
        await homePage.openPage();

        // Trigger global search (should navigate to search results context)
        await homePage.submitSearch();

        // Select "Oldest" and verify
        await communitySearchPage.selectSortOption("Oldest");
        await expect(communitySearchPage.selectedSortOption).toHaveText("Oldest");

        // Select "Newest" and verify
        await communitySearchPage.selectSortOption("Newest");
        await expect(communitySearchPage.selectedSortOption).toHaveText("Newest");

        // Select "Version" and verify
        await communitySearchPage.selectSortOption("Version");
        await expect(communitySearchPage.selectedSortOption).toHaveText("Version");

        // Select "Most viewed" and verify
        await communitySearchPage.selectSortOption("Most viewed");
        await expect(communitySearchPage.selectedSortOption).toHaveText("Most viewed");
      }
    );

    //-----------------------------------------------------------------------------------

    test("Share", async ({ api, users, recordDetailPage }) => {
      const record = await createRecord(api);
      const user = users.reader;

      // Open Share dialog
      await recordDetailPage.openPage(record.id);
      await recordDetailPage.openShareDialog();

      // Open "Add people" section and add a user by email
      await recordDetailPage.openAddPeople();
      await recordDetailPage.addUserToShare(user.email);

      // Set permission level to "Can edit"
      await recordDetailPage.setSharePermission("Can edit");

      // Confirm adding the selected user
      await recordDetailPage.confirmShareAdd();

      // Verify that the user appears in the share list (shown by full name)
      await expect(recordDetailPage.shareRow(user.name)).toBeVisible();

      // Verify that the user has the correct permission
      await expect(recordDetailPage.sharePermission(user.name)).toContainText(
        "Can edit"
      );
    });
  });
}
