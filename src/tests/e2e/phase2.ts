import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { createCommunity } from "../../fixtures/seed";

/**
 * Tests that must not run in parallel with others: lists of the newest items, which
 * communities and records created by other tests would push out. Register them in
 * a spec of the `chromium-phase2` project (one worker, after the other projects).
 * @param test The test object, with the repository's fixtures.
 */
export function phase2Tests(test: InvenioTest) {
  test.describe("Phase 2", () => {
    test("New communities on the communities front page", async ({
      api,
      communitiesPage,
      page,
    }) => {
      const community = await createCommunity(api);
      const card = await communitiesPage.showNewCommunity(community.slug);
      await card.click();
      await expect(page).toHaveURL(new RegExp(`/communities/${community.slug}(/|$)`));
    });
  });
}
