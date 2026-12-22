import { Locator } from "@playwright/test";

import { BasePage } from "./basePage";

/**
 * Class representing a search page with a list of search results.
 * Provides navigation and validation of search results page.
 */

export class SearchPage extends BasePage {
  /*
   * Navigate to the search results page.
   */
  async openPage(): Promise<void> {
    await this.page.goto("/search");
    await this.validatePageLoaded();
  }

  /**
   * Validates that the search page has loaded by checking for the search result list.
   */
  async validatePageLoaded(): Promise<void> {
    await super.validatePageLoaded();
    await this.page.waitForSelector(this.locators.searchPage.searchResultList);
  }

  /**
   * Toggles a facet checkbox.
   * @param key The facet value, e.g. "image" (resource type) or "open" (access status).
   */
  async toggleFilterCheckbox(key: string): Promise<void> {
    await this.page.locator(this.locators.searchPage.filterCheckbox(key)).click();
  }

  /**
   * Goes to a page of the results.
   * @param page The page number.
   */
  async goToResultsPage(page: number): Promise<void> {
    await this.page.locator(this.locators.searchPage.pageLink(page)).click();
  }

  // VERIFICATION ------------------------------------------------------------------------

  /** The list of the results on the current page. */
  get resultsList(): Locator {
    return this.visible(this.locators.searchPage.resultsList);
  }

  /**
   * The results list, if it has exactly `count` results on the page.
   * @param count Expected number of results.
   */
  resultsCount(count: number): Locator {
    return this.visible(this.locators.searchPage.resultsCount(count));
  }

  /** The "no matches" message. */
  get emptyResults(): Locator {
    return this.visible(this.locators.searchPage.emptyResults);
  }
}
