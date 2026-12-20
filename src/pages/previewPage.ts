import { expect } from "@playwright/test";

import type { Creator, RecordForm } from "../fixtures/depositionData";
import { Locators } from "../locators";
import { FileObject } from "../types";
import { BasePage } from "./basePage";

/**
 * Class representing a preview / record detail page.
 * Provides methods for verifying record details, uploaded files, metadata, and creator information.
 */

export class PreviewPage<T extends Locators = Locators> extends BasePage<T> {
  // VALIDATION ------------------------------------------------------------------------

  /**
   * Validates that the preview page has fully loaded by checking the record title element.
   */
  async validatePageLoaded(): Promise<void> {
    await super.validatePageLoaded();
    // check that the record title element is visible - these checks can be extended
    await expect(
      this.page.locator(this.locators.uploadPage.recordTitleHeader)
    ).toBeVisible();
  }

  // VERIFICATIONS ---------------------------------------------------------------------

  /**
   * Verifies the informational message shown when a draft is being previewed.
   */
  async verifySaveDraftPreview(): Promise<void> {
    const successMessage = this.page.locator(
      this.locators.previewPage.saveDraftInfoMessage
    );
    await expect(successMessage).toContainText(
      "You are previewing a new record that has not yet been published."
    );
  }

  /**
   * Verifies the informational message shown when only published versions are displayed.
   */
  async verifySaveDraftPreviewVersions(): Promise<void> {
    const successMessage = this.page.locator(
      this.locators.previewPage.saveDraftVersionsInfoMessage
    );
    // older versions: "Only published versions are displayed."
    await expect(successMessage).toContainText(
      /This version of the record has not yet been published|Only published versions are displayed/
    );
  }

  /**
   * Verifies that the uploaded file is visible in the preview page.
   * @param file The file to verify, either as a string (filename) or a FileObject.
   */
  async verifyUploadedFile(file: string | FileObject): Promise<void> {
    await this.waitForUploadedFilesTable();

    const filename = typeof file === "string" ? file : file.name;
    const uploaded = this.page.locator(this.locators.uploadPage.uploadedFile(filename));

    await expect(uploaded).toBeVisible({ timeout: 10000 });
  }

  /**
   * Verifies the creators, in order, as "Family, Given".
   * @param creators Expected creators.
   */
  async verifyCreators(creators: Creator[]): Promise<void> {
    await expect(this.page.locator(this.locators.previewPage.creator)).toContainText(
      creators.map((c) => `${c.familyName}, ${c.givenName}`)
    );
  }

  /**
   * Verifies that the record title on the page matches the expected title.
   * Fails the test if the title does not match.
   * @param expectedTitle The title string that should appear on the page.
   */
  async verifyTitle(expectedTitle: string): Promise<void> {
    const titleLocator = this.page.locator(this.locators.uploadPage.recordTitleHeader);

    // Wait until the record title becomes visible
    await titleLocator.waitFor({ state: "visible" });

    const titleText = (await titleLocator.textContent())?.trim();

    if (titleText !== expectedTitle.trim()) {
      throw new Error(`Expected title "${expectedTitle}", but found "${titleText}".`);
    }
  }

  /**
   * Verifies that the resource type matches the expected value.
   * @param expectedValue Expected resource type text.
   */
  async verifyResourceType(expectedValue: string): Promise<void> {
    const locator = this.page.locator(this.locators.previewPage.resourceType);
    await locator.waitFor({ state: "visible" });
    const actualValue = (await locator.textContent())?.trim();
    if (actualValue !== expectedValue) {
      throw new Error(
        `Expected Resource type "${expectedValue}", but found "${actualValue}"`
      );
    }
  }

  /**
   * Verifies the given fields of a deposit form on the preview (see `DepositPage.fill`).
   * @param form The filled form.
   */
  async verify(form: RecordForm): Promise<void> {
    if (form.title !== undefined) await this.verifyTitle(form.title);
    if (form.resourceType !== undefined)
      await this.verifyResourceType(form.resourceType);
    if (form.creators?.length) await this.verifyCreators(form.creators);
    if (form.metadataOnly) await this.verifyMetadataOnly();
    for (const file of form.files ?? []) await this.verifyUploadedFile(file);
  }

  /**
   * Verifies that the record is marked as metadata-only.
   */
  async verifyMetadataOnly(): Promise<void> {
    const locator = this.page.locator(this.locators.previewPage.metadataOnlyLabel);
    await expect(locator).toBeVisible({ timeout: 5000 });
  }

  // GETTERS ---------------------------------------------------------------------------

  /**
   * Gets the record title text.
   * @returns The title text of the record.
   */
  async getRecordTitle(): Promise<string> {
    return await this.page
      .locator(this.locators.uploadPage.recordTitleHeader)
      .innerText();
  }

  /**
   * Waits until at least one uploaded file row is visible in the table.
   */
  async waitForUploadedFilesTable(): Promise<void> {
    await this.page
      .locator(this.locators.previewPage.uploadedFilesRows)
      .first()
      .waitFor({ state: "visible" });
  }
}
