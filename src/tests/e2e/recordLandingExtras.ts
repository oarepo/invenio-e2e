import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { FIXTURE_RECORD, createRecord, findRecordByTitle } from "../../fixtures/seed";

/**
 * Record landing page tests: citation, export, files.
 * @param test The Playwright test fixture enhanced by `InvenioTest`.
 * @param options Repository-specific data.
 * @param options.exportFormats Keys of the export formats the Export test downloads.
 */
export function recordLandingExtrasTests(
  test: InvenioTest,
  { exportFormats = ["dcat-ap", "json-ld", "json", "datacite-json"] } = {}
) {
  test.describe("Record Landing Page – Extras", () => {
    test("Citation", { tag: "@readonly" }, async ({ api, recordDetailPage }) => {
      const record = await findRecordByTitle(api, FIXTURE_RECORD);
      await recordDetailPage.openPage(record.id);

      // Harvard
      await recordDetailPage.selectCitationStyle("harvard-cite-them-right");
      expect(await recordDetailPage.getSelectedStyle()).toBe("harvard-cite-them-right");
      const citationHarvard = await recordDetailPage.getCitationText();
      expect(citationHarvard).toMatch(/^[\w ,.]+\(\d{4}\)/);

      // APA
      await recordDetailPage.selectCitationStyle("apa");
      expect(await recordDetailPage.getSelectedStyle()).toBe("apa");
      const citationApa = await recordDetailPage.getCitationText();
      expect(citationApa).toMatch(/^\w+.*\(\d{4}/);

      // IEEE
      await recordDetailPage.selectCitationStyle("ieee");
      expect(await recordDetailPage.getSelectedStyle()).toBe("ieee");
      const citationIeee = await recordDetailPage.getCitationText();
      expect(citationIeee).toMatch(/\[\d+\]/);
    });

    //-----------------------------------------------------------------------------------

    test("Export", { tag: "@readonly" }, async ({ api, recordDetailPage, page }) => {
      const record = await findRecordByTitle(api, FIXTURE_RECORD);
      await recordDetailPage.openPage(record.id);

      for (const format of exportFormats) {
        await recordDetailPage.selectFileFormat(format);

        const downloadPromise = recordDetailPage.clickExportButton();
        const download = await Promise.race([
          downloadPromise,
          page.waitForEvent("download", { timeout: 15000 }),
        ]);

        expect(download).toBeTruthy();
      }
    });

    //-----------------------------------------------------------------------------------

    test("Files", async ({ api, recordDetailPage }) => {
      const record = await createRecord(api, { files: ["Anon.jpg"] });
      await recordDetailPage.openPage(record.id);

      await recordDetailPage.clickDownload();
      await recordDetailPage.clickDownloadAll();
      await recordDetailPage.clickPreview();

      await expect(recordDetailPage.filesPreviewContainer).toBeVisible();
      await expect(recordDetailPage.filesPreviewIframe).toBeVisible();
    });
  });
}
