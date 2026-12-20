import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { createCommunity, submitDraftForReview } from "../../fixtures/seed";

export function communityRequestsTests(test: InvenioTest) {
  test.describe("Communities – Requests", () => {
    test("Accept and Publish Request", async ({ api, communityDetailPage }) => {
      // community where every submission (even the owner's) must be reviewed,
      // with one open submission request
      const community = await createCommunity(api, { review_policy: "closed" });
      await submitDraftForReview(api, community);

      // Go to the community -> Requests -> Accept & publish
      await communityDetailPage.openPage(community.slug);
      await communityDetailPage.navigateToRequestsSection();
      await communityDetailPage.acceptAndPublishFirstRequest();

      // Verify it ended up in Closed
      await communityDetailPage.navigateToClosedRequests();
      expect(await communityDetailPage.hasAnyClosedRequest()).toBeTruthy();
    });
  });
}
