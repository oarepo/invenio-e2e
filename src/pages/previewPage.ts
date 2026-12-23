import { expect } from "@playwright/test";

import type { Creator, RdmRecordForm, RecordForm } from "../fixtures/depositionData";
import { FileObject } from "../types";
import { BasePage } from "./basePage";

/**
 * Class representing a preview / record detail page.
 * Provides methods for verifying record details, uploaded files, metadata, and creator information.
 */

export class PreviewPage extends BasePage {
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
    await expect(successMessage).toBeVisible();
  }

  /**
   * Verifies the informational message shown when only published versions are displayed.
   */
  async verifySaveDraftPreviewVersions(): Promise<void> {
    const successMessage = this.page.locator(
      this.locators.previewPage.saveDraftVersionsInfoMessage
    );
    await expect(successMessage).toBeVisible();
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
   * Verifies the record's resource type.
   * @param id Expected resource type id, e.g. "dataset".
   */
  async verifyResourceType(id: string): Promise<void> {
    await expect(
      this.page.locator(this.locators.previewPage.resourceType(id))
    ).toBeVisible();
  }

  /**
   * Verifies the given fields of a deposit form on the preview (see `DepositPage.fill`).
   * @param form The filled form.
   */
  async verify(form: RecordForm): Promise<void> {
    const f = form as RdmRecordForm;
    if (f.title !== undefined) await this.verifyTitle(f.title);
    if (f.resourceType !== undefined) await this.verifyResourceType(f.resourceType);
    if (f.creators?.length) await this.verifyCreators(f.creators);
    for (const text of this.metadataTexts(f)) await this.verifyText(text);
    if (f.metadataOnly) await this.verifyMetadataOnly();
    for (const file of f.files ?? []) await this.verifyUploadedFile(file);
  }

  /**
   * The texts the optional metadata fields of a form show on the preview (labels of
   * vocabulary values, as given in the form).
   * @param form The filled form.
   * @returns The texts, one per value.
   */
  metadataTexts(form: RdmRecordForm): string[] {
    return [
      ...(form.additionalTitles ?? []).map((t) => t.text),
      ...(form.creators ?? []).flatMap((c) => c.affiliations ?? []),
      ...(form.description ? [form.description] : []),
      ...(form.additionalDescriptions ?? []).flatMap((d) => [d.text, d.type]),
      ...(form.contributors ?? []).flatMap((c) => [
        `${c.familyName}, ${c.givenName}`,
        ...(c.affiliations ?? []),
      ]),
      ...(form.publisher ? [form.publisher] : []),
      ...(form.version ? [form.version] : []),
      ...(form.languages ?? []),
      ...(form.subjects ?? []),
      ...(form.licenses ?? []),
      ...(form.copyright ? [form.copyright] : []),
      ...(form.dates ?? []).flatMap((d) => [d.date, d.type]),
      ...(form.identifiers ?? []).map((i) => i.identifier),
      ...(form.funding ?? []).flatMap((f) =>
        [f.funder, f.awardNumber, f.awardTitle].filter((t): t is string => !!t)
      ),
      ...(form.relatedIdentifiers ?? []).flatMap((r) => [r.identifier, r.relationType]),
      ...(form.references ?? []),
    ];
  }

  /**
   * Verifies that a text is on the page.
   * ponytail: anywhere on the page, not in the field's section; add section locators
   * when two fields can show the same text.
   * @param text The expected text.
   */
  async verifyText(text: string): Promise<void> {
    await expect(this.page.locator("body"), text).toContainText(text);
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
