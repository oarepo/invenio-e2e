import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import {
  createCommunity,
  createCommunityWithRecords,
  featureCommunity,
} from "../../fixtures/seed";

export function newCommunityTests(test: InvenioTest) {
  test.describe("Communities – New Community", () => {
    test("Create new community", async ({
      homePage,
      newCommunityPage,
      communitiesPage,
    }) => {
      await homePage.openPage();

      // Navigate to "New community" via Quick Create
      await homePage.selectNewCommunity();

      // Fill community name & identifier
      const communityName = await newCommunityPage.fillCommunityName(
        `Community ${Date.now()}`
      );
      await newCommunityPage.fillCommunityIdentifier();

      // Create community
      await newCommunityPage.clickCreateCommunity();

      // Navigate to Communities list and verify the new community is listed
      // (not necessarily first: tests running in parallel create communities too)
      await homePage.goToCommunitiesPage();
      await communitiesPage.refreshAndWaitForCommunity(communityName, 30000);
    });

    //-----------------------------------------------------------------------------------

    test(
      "Communities - Search",
      { tag: "@readonly" },
      async ({
        homePage,
        communitiesPage,
        communitySearchPage,
        communityData,
        page,
      }) => {
        // Search for the community loaded from the app_data fixtures
        await homePage.openPage();
        await homePage.goToCommunitiesPage();
        await communitiesPage.fillSearchField(communityData.public.name);
        await communitiesPage.submitSearch();

        // Change sorting
        await communitySearchPage.selectSortOption("oldest");

        // Verify sorting selection
        await expect(page).toHaveURL(/[?&]sort=oldest(&|$)/);
      }
    );

    //-----------------------------------------------------------------------------------

    test("Community search - visibility filter and sort", async ({
      api,
      communitySearchPage,
    }) => {
      // the owner sees both: a public community, then (newer) a restricted one
      const older = await createCommunity(api);
      const newer = await createCommunity(api, { visibility: "restricted" });

      await communitySearchPage.search(`slug:(${older.slug} OR ${newer.slug})`);
      await communitySearchPage.selectSortOption("oldest");
      await expect(communitySearchPage.results).toHaveText([older.title, newer.title]);
      await communitySearchPage.selectSortOption("newest");
      await expect(communitySearchPage.results).toHaveText([newer.title, older.title]);

      await communitySearchPage.toggleFilterCheckbox("restricted");
      await expect(communitySearchPage.results).toHaveText([newer.title]);
      await communitySearchPage.toggleFilterCheckbox("restricted");
      await communitySearchPage.toggleFilterCheckbox("public");
      await expect(communitySearchPage.results).toHaveText([older.title]);
    });

    //-----------------------------------------------------------------------------------

    test("Featured community on the home page", async ({
      api,
      apiAs,
      homePage,
      loginAs,
    }) => {
      const community = await createCommunity(api);
      const unfeature = await featureCommunity(await apiAs("admin"), community);
      try {
        // anyone sees it in the carousel (the list is search based: reload until it is in)
        await loginAs("anonymous");
        await expect(async () => {
          await homePage.openPage();
          const slide = await homePage.showFeaturedCommunity(community.slug);
          await expect(slide).toBeVisible({ timeout: 2_000 });
        }).toPass();
      } finally {
        // featured entries stay on the home page: remove it
        await unfeature();
      }
    });

    //-----------------------------------------------------------------------------------

    test(
      "Community Visibility - Public",
      { tag: "@readonly" },
      async ({ communityDetailPage, communityData, loginAs }) => {
        // Public communities (both public fixtures) are accessible to anonymous users
        await loginAs("anonymous");
        for (const community of [communityData.public, communityData.review]) {
          expect(
            await communityDetailPage.isAccessible(community.identifier)
          ).toBeTruthy();
          expect(await communityDetailPage.getCommunityHeaderName()).toBe(
            community.name
          );
        }
      }
    );

    //-----------------------------------------------------------------------------------

    // the restricted fixture community: only the admin (no one is a member) sees it
    for (const [user, sees] of [
      ["anonymous", false],
      ["reader", false],
      ["admin", true],
    ] as const) {
      test(
        `Restricted fixture community - ${user}`,
        { tag: "@readonly" },
        async ({
          communityDetailPage,
          communitySearchPage,
          communityData,
          loginAs,
        }) => {
          const { public: open, restricted } = communityData;
          await loginAs(user);
          expect(await communityDetailPage.isAccessible(restricted.identifier)).toBe(
            sees
          );

          // search for both fixture communities: the public one shows the results are in
          await communitySearchPage.search(
            `slug:(${open.identifier} OR ${restricted.identifier})`
          );
          await expect(communitySearchPage.result(open.name)).toBeVisible();
          await expect(communitySearchPage.result(restricted.name)).toHaveCount(
            sees ? 1 : 0
          );
        }
      );
    }

    //-----------------------------------------------------------------------------------

    test("Community Visibility - Restricted", async ({
      api,
      communityDetailPage,
      loginAs,
    }) => {
      const community = await createCommunity(api);

      // Go to Settings -> Privileges
      await communityDetailPage.openPage(community.slug, "settings/privileges");

      // Set community visibility to Restricted and save
      await communityDetailPage.setCommunityVisibility("restricted");
      await communityDetailPage.clickSaveButtonPrivileges();

      // Restricted community is not accessible to anonymous users
      await loginAs("anonymous");
      expect(await communityDetailPage.isAccessible(community.slug)).toBeFalsy();
    });

    //-----------------------------------------------------------------------------------

    test("Edit community", async ({ api, communityDetailPage }) => {
      const community = await createCommunity(api);

      await communityDetailPage.openPage(community.slug, "settings");

      // Change community name and save
      const editedCommunityName = await communityDetailPage.editCommunityName();
      await communityDetailPage.clickSaveButton();

      // Verify the name was successfully updated
      await communityDetailPage.verifyUpdatedCommunityName(editedCommunityName);
    });

    //-----------------------------------------------------------------------------------

    test("Delete community", async ({
      api,
      homePage,
      communitiesPage,
      communityDetailPage,
    }) => {
      const community = await createCommunity(api);

      await communityDetailPage.openPage(community.slug, "settings");

      // Open delete dialog
      await communityDetailPage.clickDeleteCommunityButton();

      // Confirm deletion options
      await communityDetailPage.clickMembersConfirmCheckbox();
      await communityDetailPage.clickRecordsConfirmCheckbox();
      await communityDetailPage.clickSlugConfirmCheckbox();

      // Fill delete confirmation input and permanently delete the community
      await communityDetailPage.fillDeleteConfirmationInput();
      await communityDetailPage.clickPermanentlyDeleteButton();

      // Verify the deleted community is not present in the list
      await homePage.goToCommunitiesPage();
      await communitiesPage.verifyCommunityNotPresent(community.title);
    });

    //-----------------------------------------------------------------------------------

    test("Search - In the Community", async ({ api, apiAs, communityDetailPage }) => {
      // community with an open, a metadata-only and an embargoed record
      const community = await createCommunityWithRecords(api, {
        curator: await apiAs("curator"),
      });
      await communityDetailPage.openPage(community.slug);

      // Verify the number of found results (3)
      await expect(communityDetailPage.resultsCount(3)).toBeVisible();

      const statuses = ["embargoed", "metadata-only", "open"];

      for (const status of statuses) {
        // Toggle filter on and validate the number of results (1)
        await communityDetailPage.toggleAccessStatusCheckbox(status);
        await expect(communityDetailPage.resultsCount(1)).toBeVisible();

        // Toggle filter off and validate the number of results (3)
        await communityDetailPage.toggleAccessStatusCheckbox(status);
        await expect(communityDetailPage.resultsCount(3)).toBeVisible();
      }
    });
  });
}
