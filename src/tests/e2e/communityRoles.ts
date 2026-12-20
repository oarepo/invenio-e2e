import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { addMember, createCommunity, createRecord } from "../../fixtures/seed";

const roles = [
  { role: "reader", shouldSeeEdit: false },
  { role: "curator", shouldSeeEdit: true },
  { role: "manager", shouldSeeEdit: true },
  { role: "owner", shouldSeeEdit: true },
] as const;

export function communityRolesTests(test: InvenioTest) {
  test.describe("Communities – Roles", () => {
    for (const { role, shouldSeeEdit } of roles) {
      const title = `Role - ${role.charAt(0).toUpperCase()}${role.slice(1)}`;

      test(title, async ({ api, apiAs, loginAs, recordDetailPage }) => {
        // community with one record and the role user as a member
        const community = await createCommunity(api);
        const record = await createRecord(api, { community });
        await addMember(api, community, await apiAs(role), role);

        // As the member, check the permission by the Edit button visibility
        await loginAs(role);
        await recordDetailPage.openPage(record.id);
        await expect(recordDetailPage.editButton).toBeVisible({
          visible: shouldSeeEdit,
        });
      });
    }
  });
}
