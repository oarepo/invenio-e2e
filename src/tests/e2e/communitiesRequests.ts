import { APIRequestContext, expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { communityRoles } from "../../fixtures/communityRoles";
import { currentModel } from "../../fixtures/model";
import {
  createCommunity,
  createRecord,
  ensureMember,
  findRecordByTitle,
  seedSteps,
  submitDraftForReview,
  waitForCommunityRecords,
} from "../../fixtures/seed";
import { MyDashboardPage } from "../../pages";

export function communityRequestsTests(test: InvenioTest) {
  test.describe("Communities – Requests", () => {
    /**
     * A community where every submission is reviewed, with a curator, and a draft of
     * the default user submitted to it.
     * @param api API context of the default user (the community's owner).
     * @param curator API context of the curator.
     * @returns The draft and the open submission request.
     */
    async function openSubmission(api: APIRequestContext, curator: APIRequestContext) {
      const community = await createCommunity(
        api,
        { review_policy: "closed" },
        { curator }
      );
      const draft = await createRecord(api, {
        title: `E2E Submission ${Date.now()}`,
        publish: false,
      });
      const request = await seedSteps.submitToCommunity(api, draft.id, community);
      return { draft, request };
    }

    /**
     * The request's status, read through the API.
     * @param api API context of a user that can read the request.
     * @param id Id of the request, e.g. from its API response.
     * @returns The status, e.g. "submitted".
     */
    async function requestStatus(api: APIRequestContext, id: string): Promise<string> {
      return (
        (await (await api.get(`/api/requests/${id}`)).json()) as { status: string }
      ).status;
    }

    /**
     * Opens a request and waits for a comment: the timeline comes from the search
     * index, so a comment just posted by another user may need a reload to show.
     * @param page The dashboard page.
     * @param id Id of the request, e.g. from its API response.
     * @param text A part of the comment's text.
     */
    async function openRequestWithComment(
      page: MyDashboardPage,
      id: string,
      text: string
    ) {
      await expect(async () => {
        await page.openRequest(id);
        await expect(page.requestComment(text)).toBeVisible({ timeout: 2_000 });
      }).toPass();
    }

    test("Comment on a submission", async ({
      api,
      apiAs,
      loginAs,
      myDashboardPage,
    }) => {
      const { request } = await openSubmission(api, await apiAs("curator"));

      // the submitter asks, the curator sees the question and answers
      const question = `Question ${Date.now()}`;
      await myDashboardPage.openRequest(request.id);
      await myDashboardPage.commentOnRequest(question);
      await expect(myDashboardPage.requestComment(question)).toBeVisible();

      const answer = `Answer ${Date.now()}`;
      await loginAs("curator");
      await openRequestWithComment(myDashboardPage, request.id, question);
      await myDashboardPage.commentOnRequest(answer);
      await expect(myDashboardPage.requestComment(answer)).toBeVisible();

      // commenting leaves the request open
      expect(await requestStatus(api, request.id)).toBe("submitted");
    });

    //-----------------------------------------------------------------------------------

    test("Decline a submission with a reason", async ({
      api,
      apiAs,
      loginAs,
      myDashboardPage,
    }) => {
      const { draft, request } = await openSubmission(api, await apiAs("curator"));

      const reason = `Declined because ${Date.now()}`;
      await loginAs("curator");
      await myDashboardPage.openRequest(request.id);
      await myDashboardPage.closeRequest("decline", reason);

      // the submitter sees the reason; the record is not published
      await loginAs("user");
      await openRequestWithComment(myDashboardPage, request.id, reason);
      expect(await requestStatus(api, request.id)).toBe("declined");
      expect((await api.get(`${currentModel().apiBaseUrl}/${draft.id}`)).status()).toBe(
        404
      );
    });

    //-----------------------------------------------------------------------------------

    test("Cancel a submission", async ({ api, apiAs, myDashboardPage }) => {
      const { draft, request } = await openSubmission(api, await apiAs("curator"));

      await myDashboardPage.openRequest(request.id);
      await myDashboardPage.closeRequest("cancel");

      // the request is closed and the record not published
      expect(await requestStatus(api, request.id)).toBe("cancelled");
      expect((await api.get(`${currentModel().apiBaseUrl}/${draft.id}`)).status()).toBe(
        404
      );
    });

    //-----------------------------------------------------------------------------------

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
