import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import {
  createCommunity,
  createCommunityWithRecords,
  createNewVersion,
  createRecord,
  waitForCommunityRecords,
} from "../../fixtures/seed";

export function communityFiltersTests(test: InvenioTest) {
  test.describe("Community records – Filters", () => {
    test("Filter - Access status", async ({ api, communityDetailPage }) => {
      // community with an open, a metadata-only and an embargoed record
      const community = await createCommunityWithRecords(api);
      await communityDetailPage.openPage(community.slug);

      // Initial results
      expect(await communityDetailPage.isNumberPresent(3)).toBeTruthy();

      const labels = ["Embargoed", "Metadata-only", "Open"];
      for (const label of labels) {
        await communityDetailPage.toggleFilterCheckbox(label);
        expect(await communityDetailPage.isNumberPresent(1)).toBeTruthy();

        await communityDetailPage.toggleFilterCheckbox(label);
        expect(await communityDetailPage.isNumberPresent(3)).toBeTruthy();
      }
    });

    //-----------------------------------------------------------------------------------

    test("Filter - Resource types", async ({ api, communityDetailPage }) => {
      // all three records are images
      const community = await createCommunityWithRecords(api);
      await communityDetailPage.openPage(community.slug);

      expect(await communityDetailPage.isNumberPresent(3)).toBeTruthy();

      // Resource type checkbox (e.g. Image)
      await communityDetailPage.toggleFilterCheckbox("Image");

      // Same access statuses loop (as in old tests)
      const labels = ["Embargoed", "Metadata-only", "Open"];
      for (const label of labels) {
        await communityDetailPage.toggleFilterCheckbox(label);
        expect(await communityDetailPage.isNumberPresent(1)).toBeTruthy();

        await communityDetailPage.toggleFilterCheckbox(label);
        expect(await communityDetailPage.isNumberPresent(3)).toBeTruthy();
      }

      // Combine Open + Embargoed -> expect 2
      await communityDetailPage.toggleFilterCheckbox("Open");
      await communityDetailPage.toggleFilterCheckbox("Embargoed");
      expect(await communityDetailPage.isNumberPresent(2)).toBeTruthy();
    });

    //-----------------------------------------------------------------------------------

    test("Filter - Versions (View all versions)", async ({
      api,
      communityDetailPage,
    }) => {
      // community with one record that has two versions
      const community = await createCommunity(api);
      const record = await createRecord(api, { community });
      await createNewVersion(api, record);
      await waitForCommunityRecords(api, community, 1);
      await waitForCommunityRecords(api, community, 2, { allVersions: true });

      await communityDetailPage.openPage(community.slug);
      expect(await communityDetailPage.isNumberPresent(1)).toBeTruthy();

      await communityDetailPage.toggleViewAllVersions();
      expect(await communityDetailPage.isNumberPresent(2)).toBeTruthy();
    });
  });
}
