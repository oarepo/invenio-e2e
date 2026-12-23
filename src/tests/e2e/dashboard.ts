import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { createCommunity, createRecord, seedSteps } from "../../fixtures/seed";

/**
 * The user dashboard (`/me/...`): searching the uploads, communities and requests tabs,
 * and their filters. The lists are search based: the tests reload until the data is in.
 * @param test The test object, with the repository's fixtures.
 */
export function dashboardTests(test: InvenioTest) {
  test.describe("Dashboard", () => {
    test("My uploads - search", async ({ api, myDashboardPage }) => {
      const tag = `dash${Date.now()}`;
      const published = await createRecord(api, { title: `E2E ${tag} published` });
      const draft = await createRecord(api, {
        title: `E2E ${tag} draft`,
        publish: false,
      });
      const other = await createRecord(api);

      // both the published record and the draft are found, the other record is not
      await expect(async () => {
        await myDashboardPage.openTab("uploads", tag);
        await expect(myDashboardPage.recordTitle(published.title)).toBeVisible({
          timeout: 2_000,
        });
        await expect(myDashboardPage.recordTitle(draft.title)).toBeVisible({
          timeout: 2_000,
        });
      }).toPass();
      await expect(myDashboardPage.recordTitle(other.title)).toHaveCount(0);
    });

    //-----------------------------------------------------------------------------------

    test("My communities - search and visibility filter", async ({
      api,
      communitySearchPage,
      myDashboardPage,
    }) => {
      const older = await createCommunity(api);
      const newer = await createCommunity(api, { visibility: "restricted" });

      // both found (in any order: a query sorts by best match); the community list has
      // the same markup as the community search
      await expect(async () => {
        await myDashboardPage.openTab(
          "communities",
          `slug:(${older.slug} OR ${newer.slug})`
        );
        await expect(communitySearchPage.results).toHaveCount(2, { timeout: 2_000 });
      }).toPass();
      for (const { title } of [older, newer])
        await expect(
          communitySearchPage.results.filter({ hasText: title })
        ).toBeVisible();
      await communitySearchPage.toggleFilterCheckbox("restricted");
      await expect(communitySearchPage.results).toHaveText([newer.title]);
    });

    //-----------------------------------------------------------------------------------

    test("My requests - search, open and closed", async ({
      api,
      apiAs,
      myDashboardPage,
    }) => {
      // two submissions to a reviewed community; its curator declines one
      const curator = await apiAs("curator");
      const community = await createCommunity(
        api,
        { review_policy: "closed" },
        { curator }
      );
      const tag = `dash${Date.now()}`;
      const submit = async (title: string) => {
        const draft = await createRecord(api, { title, publish: false });
        return seedSteps.submitToCommunity(api, draft.id, community);
      };
      const openTitle = `E2E ${tag} open`;
      const declinedTitle = `E2E ${tag} declined`;
      await submit(openTitle);
      const declined = await submit(declinedTitle);
      expect(
        (
          await curator.post(`/api/requests/${declined.id}/actions/decline`, {
            data: {},
          })
        ).ok()
      ).toBe(true);

      // the open one is under Open, the declined one under Closed
      await expect(async () => {
        await myDashboardPage.openTab("requests", tag);
        await expect(myDashboardPage.request(openTitle)).toBeVisible({
          timeout: 2_000,
        });
        await expect(myDashboardPage.request(declinedTitle)).toHaveCount(0);
      }).toPass();
      await expect(async () => {
        await myDashboardPage.showClosedRequests();
        await expect(myDashboardPage.request(declinedTitle)).toBeVisible({
          timeout: 2_000,
        });
      }).toPass();
      await expect(myDashboardPage.request(openTitle)).toHaveCount(0);
    });
  });
}
