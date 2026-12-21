import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { communityRoles } from "../../fixtures/communityRoles";
import {
  createCommunity,
  createRecord,
  ensureMember,
  findRecordByTitle,
  seedSteps,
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

    //-----------------------------------------------------------------------------------

    test("Submission to the review fixture community", async ({
      apiAs,
      communityData,
      loginAs,
      communityDetailPage,
    }) => {
      // the submitter is a member of the review fixture community (a repository may
      // let only members submit); the admin, not a member, sees its requests
      const { identifier: slug, name } = communityData.review;
      const admin = await apiAs("admin");
      const submitter = await apiAs("submitter");
      const { id } = (await (await admin.get(`/api/communities/${slug}`)).json()) as {
        id: string;
      };
      const community = { id, slug, title: name };
      await ensureMember(admin, community, submitter, communityRoles.submitter);

      const draft = await createRecord(submitter, {
        title: `E2E fixture review ${Date.now()}`,
        publish: false,
      });
      const request = await seedSteps.submitToCommunity(submitter, draft.id, community);
      try {
        await loginAs("admin");
        await expect(async () => {
          await communityDetailPage.openPage(slug, "requests");
          await expect(communityDetailPage.requestItem(draft.title)).toBeVisible({
            timeout: 2_000,
          });
        }).toPass();
      } finally {
        // the fixture community is shared: leave no open request behind
        await submitter.post(`/api/requests/${request.id}/actions/cancel`);
      }
    });
  });
}
