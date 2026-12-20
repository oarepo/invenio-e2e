import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { createRecord, findRecordByTitle } from "../../fixtures/seed";

/** read-only record loaded from the app_data fixtures (fixtures/records.yaml) */
const FIXTURE_RECORD = "E2E fixture record: landing page";

export function recordLandingExtrasTests(test: InvenioTest) {
  test.describe("Record Landing Page – Extras", () => {
    test("Citation", async ({ api, recordDetailPage }) => {
      const record = await findRecordByTitle(api, FIXTURE_RECORD);
      await recordDetailPage.openPage(record.id);

      // Harvard
      await recordDetailPage.selectCitationStyle("Harvard");
      expect(await recordDetailPage.getSelectedStyle()).toBe("Harvard");
      const citationHarvard = await recordDetailPage.getCitationText();
      expect(citationHarvard).toMatch(/^[a-zA-Z]+[.,]?\s*\(\d{4}\)/);

      // APA
      await recordDetailPage.selectCitationStyle("APA");
      expect(await recordDetailPage.getSelectedStyle()).toBe("APA");
      const citationApa = await recordDetailPage.getCitationText();
      expect(citationApa).toMatch(/^\w+.*\(\d{4}/);

      // IEEE
      await recordDetailPage.selectCitationStyle("IEEE");
      expect(await recordDetailPage.getSelectedStyle()).toBe("IEEE");
      const citationIeee = await recordDetailPage.getCitationText();
      expect(citationIeee).toMatch(/\[\d+\]/);
    });

    //-----------------------------------------------------------------------------------

    test("Export", async ({ api, recordDetailPage, page }) => {
      const record = await findRecordByTitle(api, FIXTURE_RECORD);
      await recordDetailPage.openPage(record.id);

      const exportFormats = ["DCAT", "JSON-LD", "JSON", "DataCite JSON"];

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

      expect(await recordDetailPage.isPreviewContainerVisible()).toBeTruthy();
      expect(await recordDetailPage.isPreviewIframeInsideContainer()).toBeTruthy();
    });
  });
}
