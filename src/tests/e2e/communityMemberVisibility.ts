import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { createCommunity } from "../../fixtures/seed";

export function communityMemberVisibilityTests(test: InvenioTest) {
  test.describe("Communities – Member visibility", () => {
    for (const visibility of ["Hidden", "Public"] as const) {
      test(`Member Visibility - ${visibility}`, async ({
        api,
        loginAs,
        communityDetailPage,
      }) => {
        // the default user owns the community
        const community = await createCommunity(api);
        await communityDetailPage.openPage(community.slug);
        await communityDetailPage.navigateToMembersSection();

        // Set visibility for current user
        await communityDetailPage.setMyMemberVisibility(visibility);

        // As anonymous, verify whether the user is visible in Members list
        await loginAs("anonymous");
        await communityDetailPage.openPage(community.slug);
        await communityDetailPage.navigateToMembersSection();

        expect(await communityDetailPage.isCurrentUserListed()).toBe(
          visibility === "Public"
        );
      });
    }
  });
}
