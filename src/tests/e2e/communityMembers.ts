import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { communityRoles } from "../../fixtures/communityRoles";
import { addMember, createCommunity, inviteMember } from "../../fixtures/seed";

export function communityMembersTests(test: InvenioTest) {
  test.describe("Communities – Members & Invitations", () => {
    test("Accept Invitation", async ({
      api,
      apiAs,
      loginAs,
      myDashboardPage,
      communityDetailPage,
    }) => {
      const community = await createCommunity(api);
      await inviteMember(api, community, await apiAs("member"), communityRoles.curator);

      // As the invited user, accept the invitation in My dashboard -> Requests
      await loginAs("member");
      await myDashboardPage.navigateToMyDashboard();
      await myDashboardPage.navigateToRequests();
      await myDashboardPage.acceptRequest(community.title);

      // Verify "You" label is present in the community members
      await communityDetailPage.openPage(community.slug, "members");
      await expect(communityDetailPage.youLabel).toBeVisible();
    });

    //-----------------------------------------------------------------------------------

    test("Cancel Invitation", async ({ api, apiAs, loginAs, myDashboardPage }) => {
      const community = await createCommunity(api);
      await inviteMember(api, community, await apiAs("member"), communityRoles.curator);

      // As the invited user, decline the invitation
      await loginAs("member");
      await myDashboardPage.navigateToMyDashboard();
      await myDashboardPage.navigateToRequests();
      await myDashboardPage.declineRequest(community.title);

      await expect(myDashboardPage.request(community.title)).toHaveCount(0);
    });

    //-----------------------------------------------------------------------------------

    test("Invite New Member", async ({ api, users, communityDetailPage }) => {
      const invitee = users.reader;
      const community = await createCommunity(api);

      await communityDetailPage.openPage(community.slug, "members");

      // Invite a member (Reader role is least privileged)
      await communityDetailPage.inviteMember(invitee.email, communityRoles.reader);

      // Go to Invitations and verify the invited member is present
      await communityDetailPage.openPage(community.slug, "invitations");
      // the invitations list shows the full name, not the email
      await expect(communityDetailPage.invitationRow(invitee.name)).toBeVisible();
    });

    //-----------------------------------------------------------------------------------

    test("Change the role of an invitation", async ({
      api,
      apiAs,
      users,
      communityDetailPage,
    }) => {
      const community = await createCommunity(api);
      const invitee = await apiAs("reader");
      const requestId = await inviteMember(
        api,
        community,
        invitee,
        communityRoles.reader
      );

      // the owner changes the role in the invitations list
      await communityDetailPage.openPage(community.slug, "invitations");
      await communityDetailPage.setInvitationRole(
        users.reader.name,
        communityRoles.curator
      );

      // once accepted, the member has the new role
      const accepted = await invitee.post(`/api/requests/${requestId}/actions/accept`);
      expect(accepted.ok(), await accepted.text()).toBe(true);
      const { id: inviteeId } = (await (await invitee.get("/api/me")).json()) as {
        id: string | number;
      };
      await expect
        .poll(async () => {
          const members = (await (
            await api.get(`/api/communities/${community.id}/members`)
          ).json()) as { hits: { hits: { role: string; member: { id: string } }[] } };
          return members.hits.hits.find((m) => m.member.id === String(inviteeId))?.role;
        })
        .toBe(communityRoles.curator);
    });

    //-----------------------------------------------------------------------------------

    test("Cancel an invitation as the owner", async ({
      api,
      apiAs,
      users,
      communityDetailPage,
    }) => {
      const community = await createCommunity(api);
      const invitee = await apiAs("reader");
      const requestId = await inviteMember(
        api,
        community,
        invitee,
        communityRoles.reader
      );

      await communityDetailPage.openPage(community.slug, "invitations");
      await communityDetailPage.cancelInvitation(users.reader.name);

      // the invitation is cancelled and listed under Closed (the list is search based)
      const request = (await (
        await invitee.get(`/api/requests/${requestId}`)
      ).json()) as {
        status: string;
      };
      expect(request.status).toBe("cancelled");
      await expect(async () => {
        await communityDetailPage.openPage(community.slug, "invitations");
        await communityDetailPage.navigateToClosedRequests();
        await expect(communityDetailPage.invitationRow(users.reader.name)).toBeVisible({
          timeout: 2_000,
        });
      }).toPass();
    });

    //-----------------------------------------------------------------------------------

    test("Leave Community", async ({ api, apiAs, loginAs, communityDetailPage }) => {
      const community = await createCommunity(api);
      await addMember(api, community, await apiAs("member"), communityRoles.curator);

      // As the member, go to community members and leave
      await loginAs("member");
      await communityDetailPage.openPage(community.slug, "members");
      await communityDetailPage.leaveCommunity();

      await expect(communityDetailPage.leaveCommunityMessage).toBeVisible();
    });

    //-----------------------------------------------------------------------------------

    test("Remove Member", async ({ api, apiAs, users, communityDetailPage }) => {
      // member rows show the full name, not the email
      const memberName = users.member.name;
      const community = await createCommunity(api);
      await addMember(api, community, await apiAs("member"), communityRoles.curator);

      await communityDetailPage.openPage(community.slug, "members");
      await expect(communityDetailPage.memberRow(memberName)).toBeVisible();

      await communityDetailPage.removeMember(memberName);

      // Re-open Members until the (search index based) list is refreshed
      await expect(async () => {
        await communityDetailPage.openPage(community.slug, "members");
        await expect(communityDetailPage.memberRow(memberName)).toHaveCount(0, {
          timeout: 2_000,
        });
      }).toPass();
    });
  });
}
