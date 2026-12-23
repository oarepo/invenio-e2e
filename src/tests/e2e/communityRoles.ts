import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { AuthUser } from "../../fixtures/auth";
import { communityRoles } from "../../fixtures/communityRoles";
import { addMember, createCommunity, createRecord } from "../../fixtures/seed";

export function communityRolesTests(test: InvenioTest) {
  test.describe("Communities – Roles", () => {
    for (const { id: role, canEdit } of communityRoles.all) {
      const title = `Role - ${role.charAt(0).toUpperCase()}${role.slice(1)}`;
      // the worker's account named after the role (scripts/users.js) plays the member
      const user = role as AuthUser;

      test(title, async ({ api, apiAs, loginAs, recordDetailPage }) => {
        // community with one record and the role user as a member
        const community = await createCommunity(api);
        const record = await createRecord(api, { community });
        await addMember(api, community, await apiAs(user), role);

        // As the member, check the permission by the Edit button visibility
        await loginAs(user);
        await recordDetailPage.openPage(record.id);
        await expect(recordDetailPage.editButton).toBeVisible({
          visible: canEdit,
        });
      });
    }
  });
}
