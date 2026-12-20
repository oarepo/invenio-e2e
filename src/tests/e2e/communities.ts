import { expect } from "@playwright/test";

import { InvenioTest } from "../../fixtures";
import { createCommunity, createCommunityWithRecords } from "../../fixtures/seed";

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

    test("Communities - Search", async ({
      homePage,
      communitiesPage,
      communitySearchPage,
      communityData,
    }) => {
      // Search for the community loaded from the app_data fixtures
      await homePage.openPage();
      await homePage.goToCommunitiesPage();
      await communitiesPage.fillSearchField(communityData.public.name);
      await communitiesPage.submitSearch();

      // Change sorting
      await communitySearchPage.selectSortOption("Oldest");

      // Verify sorting selection
      const isOldestSelected = await communitySearchPage.isSortOptionSelected("Oldest");
      expect(isOldestSelected).toBeTruthy();
    });

    //-----------------------------------------------------------------------------------

    test("Community Visibility - Public", async ({
      communityDetailPage,
      communityData,
      loginAs,
    }) => {
      // A public community is accessible to anonymous users
      await loginAs("anonymous");
      expect(
        await communityDetailPage.isAccessible(communityData.public.identifier)
      ).toBeTruthy();
      expect(await communityDetailPage.getCommunityHeaderName()).toBe(
        communityData.public.name
      );
    });

    //-----------------------------------------------------------------------------------

    test("Community Visibility - Restricted", async ({
      api,
      communityDetailPage,
      loginAs,
    }) => {
      const community = await createCommunity(api);

      // Go to Settings -> Privileges
      await communityDetailPage.openPage(community.slug);
      await communityDetailPage.navigateToSettingsSection();
      await communityDetailPage.navigateToPrivilegesSection();

      // Set community visibility to Restricted and save
      await communityDetailPage.setCommunityVisibility("Restricted");
      await communityDetailPage.clickSaveButtonPrivileges();

      // Restricted community is not accessible to anonymous users
      await loginAs("anonymous");
      expect(await communityDetailPage.isAccessible(community.slug)).toBeFalsy();
    });

    //-----------------------------------------------------------------------------------

    test("Edit community", async ({ api, communityDetailPage }) => {
      const community = await createCommunity(api);

      await communityDetailPage.openPage(community.slug);
      await communityDetailPage.navigateToSettingsSection();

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

      await communityDetailPage.openPage(community.slug);
      await communityDetailPage.navigateToSettingsSection();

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

    test("Search - In the Community", async ({ api, communityDetailPage }) => {
      // community with an open, a metadata-only and an embargoed record
      const community = await createCommunityWithRecords(api);
      await communityDetailPage.openPage(community.slug);

      // Verify the number of found results (3)
      const isThreeResultsPresent = await communityDetailPage.isNumberPresent(3);
      expect(isThreeResultsPresent).toBeTruthy();

      const checkboxLabels = ["Embargoed", "Metadata-only", "Open"];

      for (const label of checkboxLabels) {
        // Toggle filter on and validate the number of results (1)
        await communityDetailPage.toggleAccessStatusCheckbox(label);
        const isOneResultPresent = await communityDetailPage.isNumberPresent(1);
        expect(isOneResultPresent).toBeTruthy();

        // Toggle filter off and validate the number of results (3)
        await communityDetailPage.toggleAccessStatusCheckbox(label);
        const isThreeResultsAfterUncheck = await communityDetailPage.isNumberPresent(3);
        expect(isThreeResultsAfterUncheck).toBeTruthy();
      }
    });
  });
}
