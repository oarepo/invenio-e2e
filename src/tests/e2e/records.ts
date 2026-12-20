import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { authUsers } from "../../fixtures/auth";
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
      expect(await recordDetailPage.isVersionV2Present()).toBeTruthy();
      await recordDetailPage.clickVersionV1();
      expect(await recordDetailPage.isVersionV1Present()).toBeTruthy();

      // Navigate to dashboard, enable "View all versions" and find the record
      await myDashboardPage.navigateToMyDashboard();
      await myDashboardPage.clickVersionsToggle();
      expect(await myDashboardPage.isRecordTitleMatching(recordTitle)).toBeTruthy();
    });

    //-----------------------------------------------------------------------------------

    test("Communities - Search", async ({ homePage, communitySearchPage }) => {
      await homePage.openPage();

      // Trigger global search (should navigate to search results context)
      await homePage.submitSearch();

      // Select "Oldest" and verify
      await communitySearchPage.selectSortOption("Oldest");
      expect(await communitySearchPage.isSortOptionSelected("Oldest")).toBeTruthy();

      // Select "Newest" and verify
      await communitySearchPage.selectSortOption("Newest");
      expect(await communitySearchPage.isSortOptionSelected("Newest")).toBeTruthy();

      // Select "Version" and verify
      await communitySearchPage.selectSortOption("Version");
      expect(await communitySearchPage.isSortOptionSelected("Version")).toBeTruthy();

      // Select "Most viewed" and verify
      await communitySearchPage.selectSortOption("Most viewed");
      expect(
        await communitySearchPage.isSortOptionSelected("Most viewed")
      ).toBeTruthy();
    });

    //-----------------------------------------------------------------------------------

    test("Share", async ({ api, recordDetailPage }) => {
      const record = await createRecord(api);
      const email = authUsers.reader.email;

      // Open Share dialog
      await recordDetailPage.openPage(record.id);
      await recordDetailPage.openShareDialog();

      // Open "Add people" section and add a user by email
      await recordDetailPage.openAddPeople();
      await recordDetailPage.addUserToShare(email);

      // Set permission level to "Can edit"
      await recordDetailPage.setSharePermission("Can edit");

      // Confirm adding the selected user
      await recordDetailPage.confirmShareAdd();

      // Verify that the user appears in the share list
      expect(await recordDetailPage.isUserInShareList(email)).toBeTruthy();

      // Verify that the user has the correct permission
      expect(
        await recordDetailPage.isPermissionPresent(email, "Can edit")
      ).toBeTruthy();
    });
  });
}
