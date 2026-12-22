import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { allowSubcommunities, createCommunity } from "../../fixtures/seed";

/**
 * Subcommunities and the parent's browse page. Every test makes its own parent:
 * only the system or a superuser may let a community have children.
 * @param test The test object, with the repository's fixtures.
 */
export function subcommunityTests(test: InvenioTest) {
  test.describe("Subcommunities", () => {
    test("Create a subcommunity from the parent", async ({
      api,
      apiAs,
      communityDetailPage,
    }) => {
      const parent = await createCommunity(api);
      await allowSubcommunities(await apiAs("admin"), parent);
      const slug = `sub-${Date.now()}`;

      // the owner of the parent creates the child: joined at once
      await communityDetailPage.createSubcommunity(
        parent.slug,
        `Subcommunity ${slug}`,
        slug
      );

      // the parent's browse page and list of subcommunities show it
      const card = await communityDetailPage.showSubcommunity(parent.slug, slug);
      await communityDetailPage.openPage(parent.slug, "browse/subcommunities");
      await expect(communityDetailPage.subcommunityItem(slug)).toBeVisible();

      // the card leads to the child, which links back to the parent
      await communityDetailPage.openPage(parent.slug, "browse");
      await card.click();
      await expect(communityDetailPage.parentCommunityLink(parent.slug)).toBeVisible();
    });

    //-----------------------------------------------------------------------------------

    test("Join a parent community, accepted by its owner", async ({
      api,
      apiAs,
      communityDetailPage,
      loginAs,
    }) => {
      const admin = await apiAs("admin");
      const parent = await createCommunity(admin);
      await allowSubcommunities(admin, parent);
      const child = await createCommunity(api);

      // the owner of the child asks to join
      await communityDetailPage.requestToJoinParent(parent.slug, child.slug);

      // the owner of the parent accepts on the parent's requests page (search based: reload)
      await loginAs("admin");
      await expect(async () => {
        await communityDetailPage.openPage(parent.slug, "requests");
        await expect(communityDetailPage.requestItem(child.title)).toBeVisible({
          timeout: 2_000,
        });
      }).toPass();
      await communityDetailPage.acceptAndPublishRequest(child.title);

      // the child is part of the parent
      await loginAs("user");
      await communityDetailPage.showSubcommunity(parent.slug, child.slug);
      await communityDetailPage.openPage(child.slug);
      await expect(communityDetailPage.parentCommunityLink(parent.slug)).toBeVisible();
    });
  });
}
