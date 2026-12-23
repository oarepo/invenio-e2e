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
      async ({ homePage, communitySearchPage, page }) => {
        await homePage.openPage();

        // Trigger global search (should navigate to search results context)
        await homePage.submitSearch();

        // Select "Oldest" and verify
        await communitySearchPage.selectSortOption("oldest");
        await expect(page).toHaveURL(/[?&]sort=oldest(&|$)/);

        // Select "Newest" and verify
        await communitySearchPage.selectSortOption("newest");
        await expect(page).toHaveURL(/[?&]sort=newest(&|$)/);

        // Select "Version" and verify
        await communitySearchPage.selectSortOption("version");
        await expect(page).toHaveURL(/[?&]sort=version(&|$)/);

        // Select "Most viewed" and verify
        await communitySearchPage.selectSortOption("mostviewed");
        await expect(page).toHaveURL(/[?&]sort=mostviewed(&|$)/);
      }
    );

    //-----------------------------------------------------------------------------------

    test("Share", async ({ api, users, loginAs, recordDetailPage, depositPage }) => {
      // restricted: only the owner and the people it is shared with see it
      const record = await createRecord(api, { access: "restricted" });
      const user = users.reader;

      // Open Share dialog
      await recordDetailPage.openPage(record.id);
      await recordDetailPage.openShareDialog();

      // Open "Add people" section and add a user by email
      await recordDetailPage.openAddPeople();
      await recordDetailPage.addUserToShare(user.email);

      // Set permission level to "edit"
      await recordDetailPage.setSharePermission("edit");

      // Confirm adding the selected user
      await recordDetailPage.confirmShareAdd();

      // Verify that the user appears in the share list (shown by full name)
      await expect(recordDetailPage.shareRow(user.name)).toBeVisible();

      // Verify that the user has the correct permission (the list shows only its
      // translated label)
      const grants = (await (
        await api.get(`/api/records/${record.id}/access/grants`)
      ).json()) as { hits: { hits: { permission: string }[] } };
      expect(grants.hits.hits.map((g) => g.permission)).toEqual(["edit"]);

      // the user can really see and edit it (a draft of the changes)
      await loginAs("reader");
      expect(await recordDetailPage.isAccessible(record.id)).toBe(true);
      await recordDetailPage.clickEdit();
      await depositPage.fillTitle(`${record.title} edited`);
      await depositPage.clickSave();
      await depositPage.verifyErrorMessages([]);
    });
  });
}
