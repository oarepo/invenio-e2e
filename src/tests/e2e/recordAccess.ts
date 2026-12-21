import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { AuthUser } from "../../fixtures/auth";
import { communityRoles } from "../../fixtures/communityRoles";
import { addMember, createCommunity, createRecord } from "../../fixtures/seed";

export function recordAccessTests(test: InvenioTest) {
  test.describe("Records – Access control", () => {
    test("Restricted community record", async ({
      api,
      apiAs,
      loginAs,
      recordDetailPage,
    }) => {
      // a restricted community with a member of every role and one record, which must
      // be restricted too (InvenioRDM rejects a public record in a restricted
      // community). Its own community: records can't be removed from a shared one.
      const community = await createCommunity(api, { visibility: "restricted" });
      for (const { id } of communityRoles.all) {
        // the worker's account named after the role (scripts/users.js)
        await addMember(api, community, await apiAs(id as AuthUser), id);
      }
      const record = await createRecord(api, { community, access: "restricted" });

      // the roles that may read restricted records and the admin see it;
      // anonymous and non-members don't
      const viewers: [AuthUser | "anonymous", boolean][] = [
        ...communityRoles.all.map(
          ({ id, canReadRestricted }): [AuthUser, boolean] => [
            id as AuthUser,
            canReadRestricted,
          ]
        ),
        ["admin", true],
        ["anonymous", false],
        ["depositor", false],
      ];
      for (const [user, sees] of viewers) {
        await loginAs(user);
        expect(await recordDetailPage.isAccessible(record.id), user).toBe(sees);
      }
    });

    //-----------------------------------------------------------------------------------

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
