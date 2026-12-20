import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { createCommunity, createRecord } from "../../fixtures/seed";

export function recordAccessTests(test: InvenioTest) {
  test.describe("Records – Access control", () => {
    test("Full Record Restricted", async ({
      api,
      loginAs,
      recordDetailPage,
      depositPage,
      communityDetailPage,
    }) => {
      // the only record of a community
      const community = await createCommunity(api);
      const record = await createRecord(api, { community, files: ["Anon.jpg"] });

      // Edit the record, set access and publish
      await recordDetailPage.openPage(record.id);
      await recordDetailPage.clickEdit();
      await depositPage.setFullRecordAccess("Restricted");
      await depositPage.clickPublish();
      await depositPage.confirmPublication();

      // Verify restricted label + access status section on landing page
      expect(await recordDetailPage.isRestrictedLabelPresent()).toBeTruthy();
      expect(await recordDetailPage.isRecordAccessStatusSectionPresent()).toBeTruthy();

      // As anonymous, the restricted record is not visible in the community listing
      // (re-open until the search index caught up with the access change)
      await loginAs("anonymous");
      await expect
        .poll(async () => {
          await communityDetailPage.openPage(community.slug);
          return await communityDetailPage.verifyRestrictedRecordNotPresent();
        })
        .toBeTruthy();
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
      await depositPage.setFilesOnlyAccess("Restricted");
      await depositPage.clickPublish();
      await depositPage.confirmPublication();

      // Verify restricted files message on landing page
      expect(await recordDetailPage.checkRestrictedMessagePresence()).toBeTruthy();

      // As anonymous, the record is visible but the files are restricted
      await loginAs("anonymous");
      await recordDetailPage.openPage(record.id);
      expect(await recordDetailPage.checkRestrictedMessagePresence()).toBeTruthy();
    });
  });
}
