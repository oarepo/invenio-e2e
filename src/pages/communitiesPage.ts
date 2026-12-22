import { Locator, expect } from "@playwright/test";

import { BasePage } from "./basePage";

/**
 * CommunitiesPage represents the Communities section of the application.
 * Provides methods to navigate, search, and verify communities.
 */

export class CommunitiesPage extends BasePage {
  // NAVIGATION ------------------------------------------------------------------------

  /**
   * Navigates to the first community in the "My communities" list.
   * Waits until the community card and the records tab are visible.
   */
  async navigateToFirstCommunity(): Promise<void> {
    const firstCommunity = this.page.locator(
      this.locators.communitiesPage.firstCommunityCard
    );

    await firstCommunity.first().click();

    await this.page.waitForSelector(this.locators.communitiesPage.recordsTab, {
      state: "visible",
    });
  }

  /**
   * Waits until the communities list is loaded (first community name is visible).
   * @param timeoutMs Max time to wait (default 30s).
   */
  async waitForListLoaded(timeoutMs: number = 30000): Promise<void> {
    const firstName = this.page
      .locator(this.locators.communitiesPage.communityNameLink)
      .first();
    await expect(firstName).toBeVisible({ timeout: timeoutMs });
  }

  /**
   * Waits until a community with the given name appears in the list (searches for it if needed).
   */
  async refreshAndWaitForCommunity(
    name: string,
    timeoutMs: number = 30000
  ): Promise<void> {
    await this.waitForListLoaded(timeoutMs);

    const match = this.page
      .locator(this.locators.communitiesPage.communityNameLink)
      .filter({ hasText: name })
      .first();

    try {
      await expect(match).toBeVisible({ timeout: Math.min(5000, timeoutMs) });
      return;
    } catch {
      // not on the first page (e.g. communities created in parallel): search for it
      // (re-open until it is indexed; a "phrase" query misses names with numbers)
      await expect(async () => {
        await this.page.goto(`/communities-search?q=${encodeURIComponent(name)}`);
        await expect(
          this.page
            .locator(this.locators.communitySearchPage.resultTitle)
            .filter({ hasText: name })
            .first()
        ).toBeVisible({ timeout: 3_000 });
      }).toPass({ timeout: timeoutMs });
    }
  }

  /**
   * Opens the communities front page and returns the card of the community in its
   * "New communities" list. The list is search based: reopen until the card is in.
   * @param slug Community slug (identifier).
   */
  async showNewCommunity(slug: string): Promise<Locator> {
    const card = this.page.locator(
      this.locators.communitiesPage.newCommunityCard(slug)
    );
    await expect(async () => {
      await this.page.goto("/communities");
      await expect(card).toBeVisible({ timeout: 2_000 });
    }).toPass();
    return card;
  }

  // FIELDS ------------------------------------------------------------------------------

  /**
   * Fills the search input field on the Communities page.
   * @param query The text to enter into the search field.
   */
  async fillSearchField(query: string): Promise<void> {
    const searchInput = this.page.locator(this.locators.communitiesPage.searchField);
    await searchInput.fill(query);
  }

  // BUTTONS ------------------------------------------------------------------------------

  /**
   * Clicks the search button to submit the community search.
   * Waits for network idle state after clicking.
   */
  async submitSearch(): Promise<void> {
    const submitButton = this.page.locator(this.locators.communitiesPage.searchButton);
    await submitButton.click();
  }

  // FLOWS -------------------------------------------------------------------------------

  /**
   * Performs a full search on the Communities page by filling the search field
   * and clicking the submit button.
   * @param query The search query to search for.
   */
  async performSearch(query: string): Promise<void> {
    await this.fillSearchField(query);
    await this.submitSearch();
  }

  // VERIFICATION ------------------------------------------------------------------------

  /**
   * Verifies that the community name at the given index matches the expected name.
   * @param expectedName The expected community name to verify.
   * @param index Index of the community in the list (default 0).
   */
  async verifyCommunityName(expectedName: string, index: number = 0): Promise<void> {
    const communityNameElement = this.page
      .locator(this.locators.communitiesPage.communityNameLink)
      .nth(index);
    await expect(communityNameElement).toHaveText(expectedName);
  }

  /**
   * Verify that the community is not present in the list.
   * @param name Name of the community expected to be absent.
   */
  async verifyCommunityNotPresent(name: string) {
    const locator = this.page.locator(this.locators.communitiesPage.communityItem, {
      hasText: name,
    });
    await expect(locator).toHaveCount(0);
  }
}
