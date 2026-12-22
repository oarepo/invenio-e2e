import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import {
  createCommunity,
  createRecord,
  waitForCommunityRecords,
} from "../../fixtures/seed";

/**
 * Community collections: needs `COMMUNITIES_COLLECTIONS_ENABLED` (set by
 * `invenio-e2e-run-server`).
 * @param test The test object, with the repository's fixtures.
 */
export function collectionTests(test: InvenioTest) {
  test.describe("Collections", () => {
    test("Create a collection, browse it and see its records", async ({
      api,
      communityDetailPage,
    }) => {
      const community = await createCommunity(api);
      const [image, dataset] = await Promise.all([
        createRecord(api, { community, resourceType: "image" }),
        createRecord(api, { community }),
      ]);
      await waitForCommunityRecords(api, community, 2);
      const id = Date.now();
      const tree = { title: `Types ${id}`, slug: `types-${id}` };
      const collection = { title: `Images ${id}`, slug: `images-${id}` };

      // the owner makes a section and a collection of the images in settings
      await communityDetailPage.createCollectionTree(
        community.slug,
        tree.title,
        tree.slug
      );
      await communityDetailPage.createCollection(
        tree.title,
        collection.title,
        collection.slug,
        "metadata.resource_type.id:image"
      );
      await expect(
        await communityDetailPage.showCollectionInSettings(
          community.slug,
          tree.title,
          collection.title
        )
      ).toBeVisible();

      // the browse page lists it and leads to its records: the image only
      await communityDetailPage.openPage(community.slug, "browse");
      await communityDetailPage.collectionLink(tree.slug, collection.slug).click();
      await expect(communityDetailPage.collectionRecord(image.id)).toBeVisible();
      await expect(communityDetailPage.collectionRecord(dataset.id)).toHaveCount(0);
    });
  });
}
