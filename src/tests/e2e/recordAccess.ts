import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { createCommunity, createRecord } from "../../fixtures/seed";

export function recordAccessTests(test: InvenioTest) {
  test.describe("Records – Access control", () => {
    test("Full Record Restricted", async ({
      api,
      apiAs,
      loginAs,
      recordDetailPage,
      depositPage,
      communityDetailPage,
    }) => {
      // the only record of a community; its curator accepts the community's requests
      const community = await createCommunity(
        api,
        {},
        { curator: await apiAs("curator") }
      );
      const record = await createRecord(api, { community, files: ["Anon.jpg"] });

      // Edit the record, set access and publish
      await recordDetailPage.openPage(record.id);
      await recordDetailPage.clickEdit();
      await depositPage.setFullRecordAccess("restricted");
      await depositPage.clickPublish();
      await depositPage.confirmPublication();

      // Verify restricted label + access status section on landing page
      await expect(recordDetailPage.restrictedLabel).toBeVisible();
      await expect(recordDetailPage.recordAccessStatusSection).toBeVisible();

      // As anonymous, the restricted record is not visible in the community listing
      // (re-open until the search index caught up with the access change)
      await loginAs("anonymous");
      await expect(async () => {
        await communityDetailPage.openPage(community.slug);
        await expect(communityDetailPage.noRecordsMessage).toBeVisible({
          timeout: 2_000,
        });
      }).toPass();
    });

    //-----------------------------------------------------------------------------------

    test("Files Only Restricted", async ({
      api,
      loginAs,
      recordDetailPage,
      depositPage,
    }) => {
      const record = await createRecord(api, { files: ["Anon.jpg"] });

      // Edit the record, set files-only restricted and publish
      await recordDetailPage.openPage(record.id);
      await recordDetailPage.clickEdit();
      await depositPage.setFilesOnlyAccess("restricted");
      await depositPage.clickPublish();
      await depositPage.confirmPublication();

      // Verify restricted files message on landing page
      await expect(recordDetailPage.restrictedFilesMessage).toBeVisible();

      // As anonymous, the record is visible but the files are restricted
      await loginAs("anonymous");
      await recordDetailPage.openPage(record.id);
      await expect(recordDetailPage.restrictedFilesMessage).toBeVisible();
    });
  });
}
