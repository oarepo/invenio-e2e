import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { createCommunity } from "../../fixtures/seed";

/**
 * Membership requests: a user asks to join a community whose member policy is open,
 * its owner accepts or declines in Members → Membership Requests. Needs
 * `COMMUNITIES_ALLOW_MEMBERSHIP_REQUESTS` (off by default; `invenio-e2e-run-server` sets it).
 * @param test The test object, with the repository's fixtures.
 */
export function membershipRequestTests(test: InvenioTest) {
  test.describe("Communities – Membership requests", () => {
    for (const action of ["accept", "decline"] as const) {
      test(`Request membership, ${action === "accept" ? "accepted" : "declined"} by the owner`, async ({
        api,
        communityDetailPage,
        loginAs,
        users,
      }) => {
        const community = await createCommunity(api, { member_policy: "open" });
        const { name } = users.reader;

        // the reader asks to join
        await loginAs("reader");
        await communityDetailPage.openPage(community.slug);
        await communityDetailPage.requestMembership(`E2E: may I join? ${Date.now()}`);

        // the owner decides (the list is search based: reload until it is in)
        await loginAs("user");
        await expect(async () => {
          await communityDetailPage.openPage(community.slug, "membership-requests");
          await expect(communityDetailPage.membershipRequestRow(name)).toBeVisible({
            timeout: 2_000,
          });
        }).toPass();
        await communityDetailPage.decideMembershipRequest(name, action);

        // the request is closed
        await expect(async () => {
          await communityDetailPage.openPage(community.slug, "membership-requests");
          await communityDetailPage.navigateToClosedRequests();
          await expect(communityDetailPage.membershipRequestRow(name)).toBeVisible({
            timeout: 2_000,
          });
        }).toPass();

        // the reader is a member only if accepted
        const members = async () =>
          (
            (await (
              await api.get(`/api/communities/${community.id}/members`)
            ).json()) as {
              hits: { hits: { member: { name: string } }[] };
            }
          ).hits.hits.map((hit) => hit.member.name);
        if (action === "accept") {
          await expect.poll(members).toContain(name);
          await communityDetailPage.openPage(community.slug, "members");
          await expect(communityDetailPage.memberRow(name)).toBeVisible();
        } else {
          expect(await members()).not.toContain(name);
        }
      });
    }

    //-----------------------------------------------------------------------------------

    test("No membership requests for a closed community", async ({
      api,
      communityDetailPage,
      locators,
      loginAs,
      page,
    }) => {
      const community = await createCommunity(api, { member_policy: "closed" });
      await loginAs("reader");
      await communityDetailPage.openPage(community.slug);
      await expect(
        page.locator(locators.communityDetailPage.requestMembershipButton)
      ).toHaveCount(0);
    });
  });
}
