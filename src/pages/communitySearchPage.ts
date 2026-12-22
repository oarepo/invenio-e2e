import { Locator } from "@playwright/test";

import { BasePage } from "./basePage";

/**
 * Represents the Community Search page.
 * Provides methods to interact with sorting and verify selected options.
 */

export class CommunitySearchPage extends BasePage {
  /**
   * Opens the communities search with a query.
   * @param query Search query, e.g. `slug:(a OR b)`.
   */
  async search(query: string): Promise<void> {
    await this.page.goto(`/communities-search?q=${encodeURIComponent(query)}`);
  }

  /**
   * A community in the search results.
   * @param title Title of the community, as shown in the results.
   */
  result(title: string): Locator {
    return this.page
      .locator(this.locators.communitySearchPage.resultTitle)
      .filter({ hasText: title });
  }

  /** The titles of the results, in their order. */
  get results(): Locator {
    return this.page.locator(this.locators.communitySearchPage.resultTitle);
  }

  // NAVIGATION -------------------------------------------------------------------------

  /**
   * Toggles a facet checkbox, e.g. the visibility "restricted".
   * @param key The facet value.
   */
  async toggleFilterCheckbox(key: string): Promise<void> {
    await this.page
      .locator(this.locators.communitySearchPage.filterCheckbox(key))
      .click();
  }

  /**
   * Selects an option from the 'Sort by' dropdown menu.
   * @param sortBy The option's key ("newest", "oldest", "bestmatch", "mostviewed", …).
   */
  async selectSortOption(sortBy: string): Promise<void> {
    // the options carry only their (translated) label: find the position of the key
    // in the search app's config
    const config = await this.page
      .locator(this.locators.communitySearchPage.searchConfig)
      .first()
      .getAttribute("data-invenio-search-config");
    const { sortOptions } = JSON.parse(config ?? "{}") as {
      sortOptions?: { sortBy: string }[];
    };
    const index = sortOptions?.findIndex((o) => o.sortBy === sortBy) ?? -1;
    if (index < 0) throw new Error(`Sort option "${sortBy}" not found`);

    await this.page.locator(this.locators.communitySearchPage.sortDropdown).click();
    await this.page
      .locator(this.locators.communitySearchPage.sortOption(index))
      .click();
  }

  // VERIFICATION ------------------------------------------------------------------------

  /** The currently selected sort option. */
  get selectedSortOption(): Locator {
    return this.visible(this.locators.communitySearchPage.sortOptionSelected);
  }
}
