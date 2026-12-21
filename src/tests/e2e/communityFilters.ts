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
    test("Filter - Access status", async ({ api, apiAs, communityDetailPage }) => {
      // community with an open, a metadata-only and an embargoed record
      const community = await createCommunityWithRecords(api, {
        curator: await apiAs("curator"),
      });
      await communityDetailPage.openPage(community.slug);

      // Initial results
      await expect(communityDetailPage.resultsCount(3)).toBeVisible();

      const statuses = ["embargoed", "metadata-only", "open"];
      for (const status of statuses) {
        await communityDetailPage.toggleFilterCheckbox(status);
        await expect(communityDetailPage.resultsCount(1)).toBeVisible();

        await communityDetailPage.toggleFilterCheckbox(status);
        await expect(communityDetailPage.resultsCount(3)).toBeVisible();
      }
    });

    //-----------------------------------------------------------------------------------

    test("Filter - Resource types", async ({ api, apiAs, communityDetailPage }) => {
      // all three records are images
      const community = await createCommunityWithRecords(api, {
        curator: await apiAs("curator"),
      });
      await communityDetailPage.openPage(community.slug);

      await expect(communityDetailPage.resultsCount(3)).toBeVisible();

      // Resource type checkbox (image)
      await communityDetailPage.toggleFilterCheckbox("image");

      // Same access statuses loop (as in old tests)
      const statuses = ["embargoed", "metadata-only", "open"];
      for (const status of statuses) {
        await communityDetailPage.toggleFilterCheckbox(status);
        await expect(communityDetailPage.resultsCount(1)).toBeVisible();

        await communityDetailPage.toggleFilterCheckbox(status);
        await expect(communityDetailPage.resultsCount(3)).toBeVisible();
      }

      // Combine Open + Embargoed -> expect 2
      await communityDetailPage.toggleFilterCheckbox("open");
      await communityDetailPage.toggleFilterCheckbox("embargoed");
      await expect(communityDetailPage.resultsCount(2)).toBeVisible();
    });

    //-----------------------------------------------------------------------------------

    test("Filter - Versions (View all versions)", async ({
      api,
      apiAs,
      communityDetailPage,
    }) => {
      // community with one record that has two versions
      const community = await createCommunity(
        api,
        {},
        { curator: await apiAs("curator") }
      );
      const record = await createRecord(api, { community });
      await createNewVersion(api, record);
      await waitForCommunityRecords(api, community, 1);
      await waitForCommunityRecords(api, community, 2, { allVersions: true });

      await communityDetailPage.openPage(community.slug);
      await expect(communityDetailPage.resultsCount(1)).toBeVisible();

      await communityDetailPage.toggleViewAllVersions();
      await expect(communityDetailPage.resultsCount(2)).toBeVisible();
    });
  });
}
