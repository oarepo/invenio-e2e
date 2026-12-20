import { Locator } from "@playwright/test";

import { Locators } from "../locators";
import { BasePage } from "./basePage";

/**
 * Represents the Community Search page.
 * Provides methods to interact with sorting and verify selected options.
 */

export class CommunitySearchPage<T extends Locators = Locators> extends BasePage<T> {
  // NAVIGATION -------------------------------------------------------------------------

  /**
   * Selects an option from the 'Sort by' dropdown menu.
   * @param option The option to select ('Newest', 'Oldest', 'Best match').
   */
  async selectSortOption(option: string): Promise<void> {
    const dropdown = this.page.locator(this.locators.communitySearchPage.sortDropdown);
    await dropdown.click();

    const optionLocator = this.page.locator(
      this.locators.communitySearchPage.sortOption(option)
    );
    await optionLocator.click();
  }

  // VERIFICATION ------------------------------------------------------------------------

  /** The currently selected sort option (use `toHaveText`). */
  get selectedSortOption(): Locator {
    return this.visible(this.locators.communitySearchPage.sortOptionSelected);
  }
}
