import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { createCommunity } from "../../fixtures/seed";

export function communityMemberVisibilityTests(test: InvenioTest) {
  test.describe("Communities – Member visibility", () => {
    for (const [visibility, title] of [
      ["hidden", "Hidden"],
      ["public", "Public"],
    ] as const) {
      test(`Member Visibility - ${title}`, async ({
        api,
        users,
        loginAs,
        communityDetailPage,
      }) => {
        // the default user owns the community
        const community = await createCommunity(api);
        await communityDetailPage.openPage(community.slug, "members");

        // Set visibility for current user
        await communityDetailPage.setMyMemberVisibility(visibility);

        // As anonymous, verify whether the user is visible in Members list
        // (anonymous sees no "You" label, so match the name; re-open until indexed)
        await loginAs("anonymous");
        await expect(async () => {
          await communityDetailPage.openPage(community.slug, "members");
          await expect(communityDetailPage.membersLoaded).toBeVisible();
          await expect(communityDetailPage.memberRow(users.user.name)).toHaveCount(
            visibility === "public" ? 1 : 0,
            { timeout: 2_000 }
          );
        }).toPass();
      });
    }
  });
}
