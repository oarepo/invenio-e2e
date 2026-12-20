import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { authUsers } from "../../fixtures/auth";
import { addMember, createCommunity, inviteMember } from "../../fixtures/seed";

export function communityMembersTests(test: InvenioTest) {
  test.describe("Communities – Members & Invitations", () => {
    // the tests share the "member" user's request inbox, so run them one by one
    test.describe.configure({ mode: "default" });

    test("Accept Invitation", async ({
      api,
      apiAs,
      loginAs,
      myDashboardPage,
      communityDetailPage,
    }) => {
      const community = await createCommunity(api);
      await inviteMember(api, community, await apiAs("member"), "curator");

      // As the invited user, accept the invitation in My dashboard -> Requests
      await loginAs("member");
      await myDashboardPage.navigateToMyDashboard();
      await myDashboardPage.navigateToRequests();
      await myDashboardPage.acceptRequestAtIndex(0);

      // Verify "You" label is present in the community members
      await communityDetailPage.openPage(community.slug);
      await communityDetailPage.navigateToMembersSection();
      expect(await communityDetailPage.isYouLabelPresent()).toBeTruthy();
    });

    //-----------------------------------------------------------------------------------

    test("Cancel Invitation", async ({ api, apiAs, loginAs, myDashboardPage }) => {
      const community = await createCommunity(api);
      await inviteMember(api, community, await apiAs("member"), "curator");

      // As the invited user, decline all requests until "All done!" appears
      await loginAs("member");
      await myDashboardPage.navigateToMyDashboard();
      await myDashboardPage.navigateToRequests();

      while (!(await myDashboardPage.isAllDoneMessagePresent())) {
        await myDashboardPage.declineRequestAtIndex(0);
      }

      expect(await myDashboardPage.isAllDoneMessagePresent()).toBeTruthy();
    });

    //-----------------------------------------------------------------------------------

    test("Invite New Member", async ({ api, communityDetailPage }) => {
      const inviteeEmail = authUsers.reader.email;
      const community = await createCommunity(api);

      await communityDetailPage.openPage(community.slug);
      await communityDetailPage.navigateToMembersSection();

      // Invite a member (Reader role is least privileged)
      await communityDetailPage.inviteMember(inviteeEmail, "Reader");

      // Go to Invitations and verify the invited member is present
      await communityDetailPage.openInvitationsTab();
      expect(await communityDetailPage.isInvitationPresent(inviteeEmail)).toBeTruthy();
    });

    //-----------------------------------------------------------------------------------

    test("Leave Community", async ({ api, apiAs, loginAs, communityDetailPage }) => {
      const community = await createCommunity(api);
      await addMember(api, community, await apiAs("member"), "curator");

      // As the member, go to community members and leave
      await loginAs("member");
      await communityDetailPage.openPage(community.slug);
      await communityDetailPage.navigateToMembersSection();
      await communityDetailPage.leaveCommunity();

      expect(await communityDetailPage.isLeaveCommunityMessageVisible()).toBeTruthy();
    });

    //-----------------------------------------------------------------------------------

    test("Remove Member", async ({ api, apiAs, communityDetailPage }) => {
      // member rows show the full name, not the email
      const memberName = authUsers.member.name;
      const community = await createCommunity(api);
      await addMember(api, community, await apiAs("member"), "curator");

      await communityDetailPage.openPage(community.slug);
      await communityDetailPage.navigateToMembersSection();
      expect(await communityDetailPage.isMemberPresent(memberName)).toBeTruthy();

      await communityDetailPage.removeMemberByEmail(memberName);

      // Re-open Members until the (search index based) list is refreshed
      await expect
        .poll(async () => {
          await communityDetailPage.navigateToSettingsSection();
          await communityDetailPage.navigateToMembersSection();
          return await communityDetailPage.isMemberPresent(memberName);
        })
        .toBeFalsy();
    });
  });
}
