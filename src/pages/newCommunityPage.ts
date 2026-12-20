import { Locators } from "../locators";
import { BasePage } from "./basePage";

/**
 * Class representing the New Community creation page.
 * Provides methods for filling fields, selecting visibility, creating a community,
 * and verifying the created community name.
 */

export class NewCommunityPage<T extends Locators = Locators> extends BasePage<T> {
  // NAVIGATION --------------------------------------------------------------------------

  // FIELDS ------------------------------------------------------------------------------

  /**
   * Fills in the Community Name field.
   * @param name Optional custom name to use. If not provided, generates a random one from test data.
   * @returns The community name that was filled.
   */
  async fillCommunityName(name: string) {
    await this.page
      .locator(this.locators.newCommunityPage.communityNameField)
      .fill(name);
    return name;
  }

  /**
   * Fills in the Community Identifier field.
   * @param identifier Optional custom identifier to use. If not provided, generates a random one from test data.
   * @returns The community identifier that was filled.
   */
  async fillCommunityIdentifier(identifier?: string) {
    const id = identifier ?? `community_${Math.floor(Math.random() * 1000000)}`;
    await this.page
      .locator(this.locators.newCommunityPage.communityIdentifierField)
      .fill(id);
    return id;
  }

  // BUTTONS -----------------------------------------------------------------------------

  /**
   * Clicks the "Create Community" button.
   */
  async clickCreateCommunity() {
    await this.page
      .locator(this.locators.newCommunityPage.createCommunityButton)
      .click();
    // wait for the redirect to the created community, so that the next
    // navigation does not abort it
    await this.page.waitForURL((url) => !url.pathname.startsWith("/communities-new"));
  }

  // VERIFICATION ------------------------------------------------------------------------
}
