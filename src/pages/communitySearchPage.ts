import { Locator } from "@playwright/test";

import { BasePage } from "./basePage";

/**
 * Represents the Community Search page.
 * Provides methods to interact with sorting and verify selected options.
 */

export class CommunitySearchPage extends BasePage {
  // NAVIGATION -------------------------------------------------------------------------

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
