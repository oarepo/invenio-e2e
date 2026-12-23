import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { createRecord } from "../../fixtures/seed";

export function recordsCrudTests(test: InvenioTest) {
  test.describe("Records – CRUD", () => {
    // a user in no community, so new uploads always show the same form (scripts/users.js)
    test.use({ defaultUser: "depositor" });
    test("Bulk File Upload", async ({
      homePage,
      depositPage,
      myDashboardPage,
      depositionData,
    }) => {
      const fileCount = 7;

      // New upload
      await homePage.openPage();
      await homePage.selectNewUpload();

      await depositPage.fill(depositionData.minimalRecord);

      // Upload multiple files
      for (let i = 0; i < fileCount; i++) {
        await depositPage.uploadFileAndConfirm("Anon.jpg");
      }

      // Publish + confirm
      await depositPage.clickPublish();
      await depositPage.confirmPublication();

      // Go to dashboard and verify record exists (basic smoke)
      await myDashboardPage.navigateToMyDashboard();
      await expect(myDashboardPage.firstRecord).toBeVisible();
    });

    //-----------------------------------------------------------------------------------

    test("Form Validation", async ({ homePage, depositPage }) => {
      // New upload
      await homePage.openPage();
      await homePage.selectNewUpload();

      // Upload a file only (no metadata)
      await depositPage.uploadFileAndConfirm("Anon.jpg");

      // Publish + confirm (should show validation errors)
      await depositPage.clickPublish();
      await depositPage.confirmPublicationIfPresent();

      // Verify validation errors are displayed
      await expect(depositPage.validationErrors).toBeVisible();
    });

    //-----------------------------------------------------------------------------------

    test("Edit Record", async ({ api, page, recordDetailPage, depositPage }) => {
      const record = await createRecord(api, { files: ["Anon.jpg"] });

      // Edit
      await recordDetailPage.openPage(record.id);
      await recordDetailPage.clickEdit();

      const newTitle = `Edited title ${Date.now()}`;
      await depositPage.fillTitle(newTitle);

      await depositPage.clickPublish();
      await depositPage.confirmPublication();

      // the same record (no new version) with the new title, and its file
      await expect(page).toHaveURL(new RegExp(`/records/${record.id}(\\?|$)`));
      expect(await recordDetailPage.getRecordTitle()).toBe(newTitle);
      await expect(recordDetailPage.versionV1HeaderLabel).toBeVisible();
      await expect(recordDetailPage.fileRow("Anon.jpg")).toBeVisible();
    });

    //-----------------------------------------------------------------------------------

    test("New version with the previous files", async ({
      api,
      recordDetailPage,
      depositPage,
    }) => {
      const record = await createRecord(api, { files: ["Anon.jpg"] });

      await recordDetailPage.openPage(record.id);
      await recordDetailPage.clickNewVersion();

      // the new version starts without files: import them, change the metadata
      await depositPage.importPreviousFiles();
      await expect(depositPage.uploadedFile("Anon.jpg")).toBeVisible();
      const newTitle = `${record.title} v2`;
      await depositPage.fillTitle(newTitle);

      await depositPage.clickPublish();
      await depositPage.confirmPublication();

      // the new version: its title and the imported file
      await expect(recordDetailPage.versionV2ActiveLabel).toBeVisible();
      expect(await recordDetailPage.getRecordTitle()).toBe(newTitle);
      await expect(recordDetailPage.fileRow("Anon.jpg")).toBeVisible();

      // the first version is unchanged
      await recordDetailPage.clickVersionV1();
      await expect(recordDetailPage.versionV1HeaderLabel).toBeVisible();
      expect(await recordDetailPage.getRecordTitle()).toBe(record.title);
      await expect(recordDetailPage.fileRow("Anon.jpg")).toBeVisible();
    });

    //-----------------------------------------------------------------------------------

    test("Delete Record", async ({ api, myDashboardPage, depositPage }) => {
      // only drafts can be deleted from the deposit form
      const draft = await createRecord(api, { publish: false });

      await depositPage.openDraft(draft.id);
      await depositPage.deleteRecord();

      // Verify record is gone from dashboard list
      await myDashboardPage.navigateToMyDashboard();
      await expect(myDashboardPage.uploadsLoaded).toBeVisible();
      await expect(myDashboardPage.recordTitle(draft.title)).toHaveCount(0);
    });
  });
}
