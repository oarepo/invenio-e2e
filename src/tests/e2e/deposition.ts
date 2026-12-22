import { expect } from "@playwright/test";

import { FileObject, appConfig } from "../..";
import { InvenioTest } from "../../fixtures";

export function depositionTests(test: InvenioTest) {
  test.describe("Deposition Tests", () => {
    // a user in no community, so new uploads always show the same form (scripts/users.js)
    test.use({ defaultUser: "depositor" });
    // the default user is already logged in (stored session)
    test.beforeEach(async ({ homePage }) => {
      await homePage.openPage();
    });

    test("Create metadata-only record", async ({
      homePage,
      previewPage,
      depositionData,
    }) => {
      const depositPage = await homePage.selectNewUpload();
      const form = depositionData.metadataOnlyRecord;
      await depositPage.fillAndSave(form);

      expect(await depositPage.clickPreview()).toBe(previewPage);
      await previewPage.verify(form);
    });

    //------------------------------------------------------------------------------------------------------

    test("Metadata fields", async ({ homePage, previewPage, depositionData }) => {
      // every optional field of the form, saved without errors and shown on the preview
      const depositPage = await homePage.selectNewUpload();
      const form = depositionData.fullRecord;
      await depositPage.fillAndSave(form);

      expect(await depositPage.clickPreview()).toBe(previewPage);
      await previewPage.verify(form);
    });

    //------------------------------------------------------------------------------------------------------

    test("Upload a file2", async ({ homePage, depositionData }) => {
      // the upload waits for the file to be listed; the save must show no errors
      const depositPage = await homePage.selectNewUpload();
      await depositPage.fillAndSave(depositionData.recordWithFile);
    });

    //------------------------------------------------------------------------------------------------------

    test("Upload a file", async ({ homePage, previewPage, depositionData }) => {
      const depositPage = await homePage.selectNewUpload();
      const form = depositionData.recordWithFile;
      await depositPage.fillAndSave(form);

      expect(await depositPage.clickPreview()).toBe(previewPage);
      await previewPage.verify(form);
    });

    //------------------------------------------------------------------------------------------------------

    test("Publish a record with a file", async ({
      homePage,
      previewPage,
      depositionData,
      page,
    }) => {
      const depositPage = await homePage.selectNewUpload();
      const form = depositionData.recordWithFile;
      await depositPage.fill(form);
      await depositPage.clickPublish();
      await depositPage.confirmPublication();

      // the published landing page (not the draft preview, `?preview=1`), which uses
      // the preview's template: title, resource type, creators and the file
      await expect(page).toHaveURL(/\/records\/[^/?]+$/);
      await previewPage.verify(form);
    });

    //------------------------------------------------------------------------------------------------------

    test("Test multipart upload", async ({ homePage, depositionData }) => {
      const depositPage = await homePage.selectNewUpload();
      const largeFile: FileObject = {
        name: "largeFile.txt",
        mimeType: "text/plain",
        buffer: Buffer.alloc(
          appConfig.s3DefaultBlockSize + Math.ceil(appConfig.s3DefaultBlockSize / 10),
          "a"
        ),
      };
      await depositPage.fillAndSave({
        ...depositionData.recordWithFile,
        files: [largeFile],
      });
    });

    //------------------------------------------------------------------------------------------------------

    test("Try to save an empty record", async ({ homePage, depositionData }) => {
      const depositPage = await homePage.selectNewUpload();
      // checks the expected "Missing data for required field." errors
      await depositPage.fillAndSave(depositionData.emptyRecord);
    });

    //------------------------------------------------------------------------------------------------------

    test("Save draft", async ({ homePage, previewPage, depositionData }) => {
      // Navigate to 'New upload'
      const depositPage = await homePage.selectNewUpload();

      // Preview is only available for a valid draft
      await depositPage.fillAndSave(depositionData.metadataOnlyRecord);

      // Click the "Save draft" button
      await depositPage.clickSave();

      // Verify success message after saving draft
      await depositPage.verifySaveDraftMessage();

      // Navigate to "Preview"
      expect(await depositPage.clickPreview()).toBe(previewPage);

      // Verify draft state in Preview
      await previewPage.verifySaveDraftPreview();
      await previewPage.verifySaveDraftPreviewVersions();
    });

    //------------------------------------------------------------------------------------------------------

    test("Apply Embargo", async ({
      homePage,
      depositPage,
      recordDetailPage,
      depositionData,
    }) => {
      // Navigate to "New upload" (Deposit page)
      await homePage.selectNewUpload();

      await depositPage.fill(depositionData.minimalRecord);

      // Upload a file
      await depositPage.uploadFileAndConfirm("Anon.jpg");

      // Set record access to "Full record -> Restricted"
      await depositPage.setFullRecordAccess("restricted");

      // Enable embargo and fill embargo fields
      await depositPage.enableEmbargo(true);
      await depositPage.setEmbargoUntilDateRelative({ days: 7 }); // e.g. +7 days
      await depositPage.fillEmbargoReason(`Automated embargo reason ${Date.now()}`);

      // Publish the record and confirm
      await depositPage.clickPublish();
      await depositPage.confirmPublication();

      // Verify embargo status on the record landing page
      await expect(recordDetailPage.embargoedLabel).toBeVisible();
      await expect(recordDetailPage.embargoedStatusSection).toBeVisible();
    });
  });
}
