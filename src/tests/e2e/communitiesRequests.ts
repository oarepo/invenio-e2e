import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import {
  createCommunity,
  findRecordByTitle,
  submitDraftForReview,
  waitForCommunityRecords,
} from "../../fixtures/seed";

export function communityRequestsTests(test: InvenioTest) {
  test.describe("Communities – Requests", () => {
    test("Accept and Publish Request", async ({
      api,
      apiAs,
      loginAs,
      communityDetailPage,
    }) => {
      // community where every submission (even the owner's) must be reviewed,
      // with one open submission request
      const community = await createCommunity(
        api,
        { review_policy: "closed" },
        { curator: await apiAs("curator") }
      );
      const draft = await submitDraftForReview(api, community);

      // the curator: Go to the community -> Requests -> Accept & publish
      await loginAs("curator");
      await communityDetailPage.openPage(community.slug, "requests");
      await communityDetailPage.acceptAndPublishRequest(draft.title);

      // Verify it ended up in Closed
      await communityDetailPage.navigateToClosedRequests();
      await expect(communityDetailPage.requestResults).toBeVisible();
    });

    //-----------------------------------------------------------------------------------

    test("Submit for review, curator accepts", async ({
      api,
      apiAs,
      loginAs,
      communityDetailPage,
      depositPage,
      depositionData,
    }) => {
      // every submission is reviewed, even the owner's
      const community = await createCommunity(
        api,
        { review_policy: "closed" },
        { curator: await apiAs("curator") }
      );
      // another open submission, so accepting the wrong one fails the test
      await submitDraftForReview(api, community);

      // the owner submits a new upload to the community from the deposit form
      const title = `E2E review ${Date.now()}`;
      await depositPage.openNewUpload(community.slug);
      await depositPage.fill({ ...depositionData.minimalRecord, title });
      await depositPage.uploadFileAndConfirm("Anon.jpg");
      await depositPage.submitToCommunity();

      // the curator accepts it from the community's requests
      await loginAs("curator");
      await communityDetailPage.openPage(community.slug, "requests");
      await communityDetailPage.acceptAndPublishRequest(title);

      // exactly one record published, and it is ours
      await waitForCommunityRecords(api, community, 1);
      await findRecordByTitle(api, title);
    });
  });
}
