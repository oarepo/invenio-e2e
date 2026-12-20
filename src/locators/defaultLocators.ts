/**
 * This module defines locators for various elements in the Invenio E2E tests.
 *
 * The `locators` object provides a structured and centralized way to reference
 * selectors used in Playwright tests. It is divided by pages and main UI sections.
 * @module locators
 */
export const locators = {
  // ------------------------ GLOBALS -----------------------

  global: {
    /** "Access denied" (older: "Permission required") heading on restricted pages. */
    permisionRequiredMessage:
      'h1:has-text("Access denied"), div.error-page h1:has-text("Permission required")',

    /**
     * Heading of the topmost dialog. Clicking it closes an open dropdown inside the
     * dialog (e.g. the multi-select user search that covers the options below it).
     */
    dialogHeading: '[role="dialog"] h2 >> nth=-1',
  },

  // ------------------------ HEADER ------------------------

  /**
   * Locators for the main site header section.
   * Includes navigation links, logo, and login-related elements.
   */
  header: {
    /** Selector for the main logo link that navigates to the home page. */
    logoLink: '#invenio-nav a.logo-link, a[href="/"]',

    /** Selector for the button that navigates to the login page. */
    logInButton: 'a[href^="/login/"]',

    /** Selector for the navigation link that opens the Communities page. */
    communitiesLink: '#invenio-menu a[href="/communities"]',

    /** Selector for the user profile dropdown button in the header. */
    userProfileDropdownButton: "#user-profile-dropdown-btn",

    /** Selector for the "Log out" action inside the user profile dropdown menu. */
    logoutMenuItem: 'role=menuitem[name="Log out"]',
  },

  // ------------------------ HOME PAGE ------------------------

  /**
   * Locators for the Home Page.
   * Contains selectors for the main search field and quick actions (e.g., creating uploads or communities).
   */
  homePage: {
    /** Selector for the search input field used to enter queries. */
    searchField: 'input[name="q"]',

    /** Selector for the button that executes a search. */
    searchButton: 'button[type="submit"]',

    /** Selector for the dropdown button providing quick creation options. */
    quickCreateButton: "#quick-create-dropdown-btn",

    /** Selector for the "New Community" menu item in the Quick Create dropdown. */
    newCommunityMenuItem: 'a[role="menuitem"][href="/communities-new"]:visible',

    /** Selector for the "New Upload" menu item in the Quick Create dropdown. */
    newUploadMenuItem: 'a[role="menuitem"][href="/uploads/new"]:visible',
  },

  // ------------------------ SEARCH PAGE ------------------------

  /**
   * Locators for the Search Results Page.
   * Includes selectors for result containers and elements displaying search output.
   */
  searchPage: {
    searchResultList: 'section[aria-label="Search results"]',
  },

  // ------------------------ UPLOAD PAGE ------------------------

  /**
   * Locators for the Upload Page.
   *
   * This section contains selectors for metadata fields, upload controls,
   * file management actions, navigation tabs, and toast messages.
   * Each locator is used to automate user interactions during record creation and editing.
   */
  uploadPage: {
    /** Selector for the title input field in the metadata form. */
    titleField: "#metadata\\.title",

    /** Selector for the "Metadata-only record" checkbox. */
    metadataOnlyCheckbox: 'div.ui.checkbox:has-text("Metadata-only record")',

    /** Selector for the resource type dropdown. */
    resourceTypeDropdown: '[name="metadata.resource_type"]',

    /** Selector for the "Add creator" button. */
    addCreatorButton: 'button:text-is("Add author")',

    /** Selector for the creator’s family name input. */
    familyNameField: 'input[name="person_or_org.family_name"]',

    /** Selector for the creator’s given name input. */
    givenNameField: 'input[name="person_or_org.given_name"]',

    /** Selector for the "Save" button in the Add Creator modal. */
    saveAddCreatorButton: 'button[name="submit"].ui.primary.button',

    /** Selector for the publication date input field. */
    publicationDateField: "input#metadata\\.publication_date",

    /**
     * Returns a selector for an uploaded file by its filename.
     * @param filename Name of the uploaded file.
     * @returns Selector for the uploaded file element.
     */
    // older versions: Uppy dashboard item; newer: files table row with the checksum
    // (shown once the upload is committed)
    uploadedFile: (filename: string) =>
      `.uppy-Dashboard-Item-name:has-text("${filename}"), tr:has(a:text-is("${filename}")):has-text("md5:")`,

    /** Selector for the "Save draft" button. */
    saveDraftButton: 'button:has-text("Save draft")',

    /** Selector for the "Publish" button. */
    publishButton: 'button:has-text("Publish")',

    /** Selector for the "Edit" button. */
    editButton: 'button:has-text("Edit")',

    /** The (hidden) file input of the deposit form's file uploader. */
    fileInput: 'input[type="file"]',

    /** The "Delete" (draft) button in the deposit form. */
    deleteButton: '#rdm-deposit-form button.negative:has-text("Delete")',

    /** The confirmation button inside the delete modal. */
    confirmDeleteButton: '.ui.modal button.negative:has-text("Delete")',

    /** Option text inside the open resource type dropdown. */
    resourceTypeOptionText: ".item .text",

    /** Selector for the "Preview" button. */
    previewButton: 'button:has-text("Preview")',

    // Community selection modal

    /** Any validation error in the deposit form (field, message box or pointing label). */
    validationErrors:
      ".field.error, div.ui.error.message, .ui.pointing.red.basic.label",

    /**
     * Returns a selector for a toast notification containing given text.
     * @param text Text contained in the toast message.
     * @returns Selector for the toast element.
     */
    toastMessage: (text: string) =>
      `[role="status"]:has-text("${text}"), .message.flashed:has-text("${text}")`,

    /** Selector for the record title displayed on the page. */
    recordTitleHeader: "#record-title",

    /**
     * Returns selector for the "Full record" access button (first pair in the section).
     * @param level "public" or "restricted".
     */
    fullRecordAccessButton: (level: "public" | "restricted") =>
      `#visibility-section button[data-testid="protection-buttons-component-${level}"] >> nth=0`,

    /**
     * Returns selector for the "Files only" access button.
     * @param level "public" or "restricted".
     */
    filesAccessButton: (level: "public" | "restricted") =>
      `[data-testid="access-files"] button[data-testid="protection-buttons-component-${level}"]`,

    /** "Apply an embargo" checkbox (record access). */
    embargoCheckbox: '[data-testid="embargo-checkbox-component"]',

    /** "Embargo until" date input. */
    embargoUntilField:
      'input[name="access.embargo.until"], input[name="embargo.until"]',

    /** "Embargo reason" input/textarea. */
    embargoReasonField:
      'textarea[name="access.embargo.reason"], textarea[name="embargo.reason"]',

    /** Button to start uploading selected files. */
    uploadFilesButton: "button.uppy-StatusBar-actionBtn--upload",

    /** Form field container indicating an error state. */
    fieldWithError: "div.field.error",

    /** Error message displayed inside invalid form fields. */
    errorMessageInsideField: "div.ui.pointing.prompt.label",
  },

  // ------------------------ PREVIEW PAGE ------------------------

  /**
   * Locators for the Preview Page section.
   * Contains draft messages, record description, uploaded files,
   * and metadata display elements.
   */
  previewPage: {
    /** Selector for the informational message displayed when a draft is saved. */
    saveDraftInfoMessage: '.message:has-text("You are previewing")',

    /** Selector for the informational message showing draft versions. */
    saveDraftVersionsInfoMessage:
      "#record-versions .message, .ui.info.message.no-border-radius.m-0",

    /** Rows of the uploaded files table. */
    uploadedFilesRows: "table.ui.striped.table.files.fluid.open tbody tr",

    /** Selector for displaying the resource type of the record. */
    resourceType: 'dl.details-list dt:has-text("Resource type") + dd',

    /** Selector for the list of creators of the record. */
    creator: "#creatibutors ul.creatibutors li .creatibutor-name",

    /** Label indicating the record is metadata-only (no files available). */
    metadataOnlyLabel:
      'span[aria-label="No files are available for this record."]:has-text("Metadata-only")',
  },

  // ------------------------ NEW COMMUNITY PAGE ------------------------

  /**
   * Locators for the New Community Page section.
   * Covers page title, input fields, buttons, and radio selections for community creation.
   */
  newCommunityPage: {
    /** Input field for entering the community name. */
    communityNameField: "#metadata\\.title",

    /** Input field for the community identifier/slug. */
    communityIdentifierField: "#slug",

    /** Button to finalize creation of the community. */
    createCommunityButton: "button.ui.icon.positive.left.labeled.button",
  },

  // ------------------------ COMMUNITIES PAGE ------------------------

  /**
   * Locators for the Communities Page section.
   * Contains page title, search functionality, community cards, and tabs.
   */
  communitiesPage: {
    /** Header of the Communities page. */
    pageTitle: 'h1:has-text("Communities")',

    /** First community card displayed on the page. */
    firstCommunityCard: 'a.ui.fluid.card[href^="/communities/"]',

    /** Tab to view records of a selected community. */
    recordsTab: 'a.item.active:has-text("Records")',

    /** Search input field for communities. */
    searchField: 'input[name="q"]',

    /** Button to perform the search action. */
    searchButton: 'button[type="submit"]',

    /** Link element for the community name. */
    communityNameLink:
      'a.ui.fluid.card[href^="/communities/"] div.content > div.header',

    /** A community in the communities list. */
    communityItem: ".community-list .community-item",
  },

  // ------------------------ COMMUNITY SEARCH PAGE ------------------------

  /**
   * Locators for the Community Search Page section.
   * Contains selectors for sorting dropdowns and options in the search results.
   */
  communitySearchPage: {
    /** Dropdown to sort community search results. */
    sortDropdown: 'div.ui.selection.dropdown[aria-label="Sort"]:visible',

    /**
     * Returns a selector for a specific sort option in the dropdown.
     * @param option The visible name of the sort option to select.
     * @returns Selector for the sort option element.
     */
    sortOption: (option: string) =>
      `div[aria-label="Sort"] [role="option"]:visible >> text="${option}"`,

    /** Selector for the currently selected sort option. */
    sortOptionSelected: 'div[aria-label="Sort"]:visible .divider.text',
  },

  // ------------------------ COMMUNITY DETAIL PAGE ------------------------

  /**
   * Locators for the Community Detail Page section.
   * Contains navigation tabs, fields, buttons, and verification elements for community details.
   */
  communityDetailPage: {
    // Navigation ----------------------------------

    /** Selector for the "Closed Requests" button */
    closedRequestsButton: 'button.request-search-filter:has-text("Closed")',

    // Fields ----------------------------------

    /** Input field for the community name */
    communityNameInput: "#metadata\\.title",

    /** Checkbox to confirm deletion of members */
    deleteMembersCheckbox: 'label[for="members-confirm"]',

    /** Checkbox to confirm deletion of records */
    deleteRecordsCheckbox: 'label[for="records-confirm"]',

    /** Checkbox to confirm deletion of slug */
    deleteSlugCheckbox: 'label[for="slug-confirm"]',

    /** Label displaying the identifier to confirm deletion */
    deleteIdentifierLabel: 'label[for="confirm-delete"] strong',

    /** Input field to enter identifier for deletion */
    deleteIdentifierInput: "#confirm-delete",

    /**
     * Returns a selector for a member role checkbox by index
     * @param index Index of the checkbox in the members list
     * @returns Selector for the member role checkbox
     */

    /** Iframe for editing curation policy content */
    curationPolicyIframe: ".tox-edit-area iframe >> nth=0",

    /** Iframe for editing the "About" page content */
    aboutPageIframe: ".tox-edit-area iframe >> nth=1",

    /** Header element showing the community name */
    headerCommunityName: 'a.ui.small.header[href*="/communities/"]:visible',

    /**
     * Returns selector for a role radio option in the invite members dialog.
     * @param role Role label (Reader, Curator, Manager, Owner).
     */
    inviteRoleRadio: (role: string) =>
      `[role="dialog"] .radio.checkbox label:text-is("${role}")`,

    /**
     * Returns selector for a community visibility radio option (Settings → Privileges).
     * @param visibility Visibility label (Public, Restricted).
     */
    visibilityOption: (visibility: string) =>
      `.field:has(input[name="access.visibility"]) label:has-text("${visibility}")`,

    memberDropdownInput: 'div.field:has-text("Member") input.search',
    memberSuggestion: (email: string) => `div.visible.menu .item:has-text("${email}")`,

    /** Row of a pending invitation; the list shows full names. */
    invitationRow: (nameOrEmail: string) => `tr:has(td:has-text("${nameOrEmail}"))`,

    /** Row of a member; the list shows full names. */
    memberRow: (nameOrEmail: string) => `tbody tr:has-text("${nameOrEmail}")`,

    /** The loaded members list: its rows, or the "no members" message. */
    membersLoaded: "tbody tr, .ui.placeholder.segment",

    memberRemoveButtonInRow: (nameOrEmail: string) =>
      `tbody tr:has-text("${nameOrEmail}") button:has-text("Remove")`,

    // Filters (re-using accessStatusCheckbox for resource types too)
    filterCheckbox: (label: string) =>
      `(//input[@aria-label="${label}"]/ancestor::div[contains(@class,"checkbox")])[2]`,

    // Requests / moderation
    acceptAndPublishConfirmButton:
      '.ui.modal button.positive:has-text("Accept and publish")',
    closedRequestsResults: ':text-matches("^[1-9][0-9]* results? found", "i")',

    // Review policy
    submissionReviewPolicyRadio: (index: number) =>
      `#submission_policy-panel .radio.checkbox >> nth=${index - 1}`,

    /** Message shown when a community has no (visible) records. */
    communityNoRecordsMessage:
      'h2.ui.header:has-text("We couldn\'t find any matches for your search")',

    // Buttons ----------------------------------

    /** Button to save changes */
    saveButton: "button.ui.icon.primary.left.labeled.button",

    /** Button to trigger community deletion */
    deleteCommunityButton: "#delete-community-button",

    /** Button to permanently delete the community */
    permanentlyDeleteButton: 'button.ui.negative.button:has-text("Permanently delete")',

    /** Button to accept changes and publish */
    acceptAndPublishButton: 'button:has-text("Accept and publish")',

    /** Button to open the invite members modal */
    inviteButton: "button.ui.tiny.compact.fluid.icon.positive.left.labeled",

    /** Button to confirm inviting members */
    inviteConfirmButton:
      'button.ui.icon.primary.left.labeled.button:has-text("Invite")',

    /** Button to leave the community */
    leaveButton: "button.ui.tiny.compact.fluid.icon.negative.left.labeled.button",

    /** Button to save privilege changes */
    saveButtonPrivileges: "button.ui.icon.primary.toggle.left.labeled.button",

    /** Slider to view all record versions */
    viewAllVersionsSlider: 'label:text("View all versions"):visible',

    leaveConfirmButton: '.ui.modal button.negative:has-text("Leave")',
    removeConfirmButton: '.ui.modal button.negative:has-text("Remove")',

    // Verification ----------------------------------

    /**
     * Returns a selector for a community member based on email
     * @param email Email of the member
     * @returns Selector for the member element
     */

    /** Label indicating the current user */
    youLabel: 'div.ui.tiny.label.primary:has-text("You")',

    /** Text content of the curation policy */
    curationPolicyText: ".ui.text.container.rich-input-content.rel-m-2.rel-pt-1",

    /** Text content of the "About" section */
    aboutText: ".ui.text.container.rel-m-2.rel-pt-1",

    /** Message shown when leaving a community */
    leaveCommunityMessage: '//div[@class="ui placeholder center aligned segment"]',

    /**
     * Returns a selector for an access status checkbox by status name
     * @param status Access status name (e.g., "Hidden", "Public")
     * @returns Selector for the access status checkbox element
     */

    accessStatusCheckbox: (status: string) =>
      `(//input[@aria-label="${status}"]/ancestor::div[contains(@class,"checkbox")])[2]`,

    /**
     * Returns selector for the "N results found" text above search results.
     * @param n Expected number of results.
     */
    resultsCount: (n: number) => `:text-matches("^${n} results? found", "i")`,

    // Member visibility (community members list)
    myVisibilityDropdown: 'tbody div[role="listbox"][aria-label^="Visibility "]',
  },

  // ------------------------ MY DASHBOARD PAGE ------------------------

  /**
   * Locators for the My Dashboard Page section.
   * Contains navigation links, action buttons, and verification selectors.
   */
  myDashboardPage: {
    // Navigation ----------------------------------

    /** Link to the user's requests page */
    requestsLink: 'a:has-text("Requests")',

    /** First record detail link */
    firstRecordDetail: "a.truncate-lines-2",

    /** First community card element */
    firstCommunityCard: 'a.ui.fluid.card[href^="/communities/"]',

    // Buttons ----------------------------------

    /** Button to edit the first record */
    editFirstRecordButton:
      '(//button[contains(@class, "ui small compact icon right floated left labeled button") and .//text()="Edit"])[1]',

    /** Returns selector for the accept button by index. */
    acceptButton: (index: number) => `button:has-text("Accept") >> nth=${index}`,

    /** Returns selector for the decline button by index. */
    declineButton: (index: number) => `button:has-text("Decline") >> nth=${index}`,

    /** Button to confirm accepting a request */
    acceptConfirmButton:
      '#accept .actions > button.ui.icon.positive.left.labeled.button:has-text("Accept")',

    /** Button to confirm declining a request */
    declineConfirmButton:
      '.actions > button.ui.icon.negative.left.labeled.button:has-text("Decline")',

    /** Toggle button for version view */
    versionsToggle: '(//div[@class="ui toggle checkbox"]/label)[2]',

    // Verification ----------------------------------

    /** Returns selector for record by title text. */
    recordTitle: (title: string) => `text=${title}`,

    /** The loaded uploads list: its items, or the "Make your first upload!" message. */
    uploadsLoaded: ".ui.divided.items, .ui.placeholder.segment",

    /** Message displayed when all tasks are done */
    allDoneMessage:
      'div.ui.placeholder.center.aligned.segment h1.ui.icon.header:has-text("All done!")',
  },

  // ------------------------ RECORD DETAIL PAGE ------------------------

  /**
   * Locators for the Record Detail (Landing) Page section.
   * Contains record header fields, record management actions, export/citation controls,
   * versions navigation, and access-status verification elements.
   */
  recordDetailPage: {
    // Fields ----------------------------------

    /** Selector for the record title heading on the landing page. */
    recordTitle: "#record-title",

    /** Selector for the citation text container (Citation section). */
    citationText: '//div[@id="citation-text"]/div[text()]',

    /** Selector for the selected citation style label (Citation dropdown). */
    citationSelectedStyle: ".ui.selection.dropdown.citation-dropdown .divider.text",

    /** Input for selecting a user to share with (Share modal). */
    shareUserInput: '[role="dialog"] input.search',

    // Suggestion row - tune this based on actual markup in your instance
    shareUserSuggestion: (email: string) =>
      `[role="dialog"] [role="option"]:has-text("${email}")`,

    // Buttons ----------------------------------

    /** Selector for the "Edit" button in the record management panel. */
    editButton: 'role=button[name="Edit"]',

    /** Selector for the "New version" button in the record management panel. */
    newVersionButton: 'role=button[name="New version"]',

    /** Selector for the "Share" button in the record management panel. */
    shareButton: 'role=button[name="Share"]',

    /** Opens "Add people" section in Share dialog. */
    addPeopleButton: 'role=button[name="Add people"]',

    /** Confirms adding user to share list (Share modal). */
    shareAddButton: 'role=button[name="Add"]',

    /** Selector for the export selection dropdown trigger. */
    exportSelectionDropdown: '//div[@aria-label="Export selection"]',

    /** Selector for the "Export" button which starts file download. */
    exportButton: 'role=button[name="Export"]',

    /** Selector for the "Download all" button (archive link). */
    downloadAllButton: '//th/a[@role="button"][contains(@class,"archive-link")]',

    /** Selector for the file "Preview" action link (if available). */
    previewButton: '//span/a[@role="button"][contains(@class,"preview-link")]',

    /** Selector for the file "Download" action link (non-preview download link). */
    downloadButton: '//span/a[@role="button"][not(contains(@class,"preview"))]',

    // Dropdowns / Dynamic locators ----------------------------------

    /**
     * Returns selector for a citation style option inside citation dropdown.
     * @param style Citation style (e.g., "Harvard", "APA", "IEEE").
     * @returns Selector for the citation style option.
     */
    citationStyleDropdown: ".ui.selection.dropdown.citation-dropdown",

    citationStyleOption: (style: string) => `.menu .item:has-text("${style}")`,

    /**
     * Returns selector for export file format option in Export selection dropdown.
     * @param format Export format label (e.g., "JSON", "JSON-LD", "DCAT", "DataCite JSON").
     * @returns Selector for the export format option.
     */
    exportFormatOption: (format: string) =>
      `//div[@aria-label="Export selection"]//span[contains(@class,"text") and normalize-space()="${format}"]`,

    /**
     * Returns selector for share permission radio option in Share dialog.
     * @param permission Permission label ("Can view" | "Can edit").
     */
    sharePermissionRadio: (permission: "Can view" | "Can edit") =>
      `label:has-text("${permission}")`,

    /**
     * Returns selector for a share access row; the list shows full names.
     * @param nameOrEmail User's full name or email.
     */
    shareRow: (nameOrEmail: string) => `tr:has-text("${nameOrEmail}")`,

    /**
     * Returns selector for the permission cell in a share row ("Can view", "Can edit").
     * @param nameOrEmail User's full name (as listed) or email.
     */
    sharePermission: (nameOrEmail: string) =>
      `tr:has-text("${nameOrEmail}") td:has-text("Can")`,

    // Navigation ----------------------------------

    /** Selector for the "Version v1" link in Versions section. */
    versionV1Link: 'div.item a.text-break:has-text("Version v1")',

    // Verification ----------------------------------

    /** Selector for active Version v2 label in Versions list. */
    versionV2ActiveLabel:
      'div.item.version.active >> div.left.floated.content >> span.text-break:text("Version v2")',

    /** Selector for the Version v1 label on the record page header. */
    versionV1HeaderLabel: 'span.label.text-muted:has-text("Version v1")',

    /** Selector for the "Embargoed" access status label. */
    embargoedLabel: "span.ui.label.horizontal.small.access-status.embargoed.mb-5",

    /** Selector for the embargoed access status section. */
    embargoedStatusSection: "section#record-access-status.ui.warning.message.rel-mt-1",

    /** Selector for the "Restricted" access status label. */
    restrictedLabel: "span.ui.label.horizontal.small.access-status.restricted.mb-5",

    /** Selector for the record access status section (restricted). */
    recordAccessStatusSection:
      "section#record-access-status.ui.negative.message.rel-mt-1",

    /** Selector for the restricted files warning message. */
    restrictedFilesMessage: "div.ui.negative.message.file-box-message",

    /** Selector for the opened file preview container. */
    filesPreviewContainer:
      "div#files-preview-accordion-panel.active.content.preview-container.open",

    /** Selector for the preview iframe inside the preview container. */
    filesPreviewIframe: "div#files-preview-accordion-panel iframe#preview-iframe",
  },

  // ---------------------------- LOGIN ----------------------------

  /**
   * Locators for the Login Page section.
   * Contains input fields and submit button for authentication.
   */
  loginPage: {
    /** Input field for the user's email */
    usernameField: "input#email",

    /** Input field for the user's password */
    passwordField: "input#password",

    /** Button to submit login credentials */
    submitButton: 'button[type="submit"]',
  },

  // ------------------------ ADMINISTRATION PAGE ------------------------

  administrationPage: {
    /** Selector for the Administration dashboard page title/header. */
    dashboardHeader: 'h1:has-text("Administration")',

    // Banners section ----------------------------------

    /** Link to the Banners section in the administration sidebar. */
    bannersSectionLink: 'a.item:has-text("Banners")',

    /** Header element for the Banners section. */
    bannersSectionHeader: 'h1:has-text("Banners")',

    /** Link to create a new banner. */
    createBannerLink: 'a.ui.button:has-text("Create")',

    bannersSearchResultsSection:
      'div#invenio-search-config section[aria-label="Search results"]',

    bannersSearchResultsRows: "table > tbody > tr",

    searchBannerRow: (message: string) =>
      `table > tbody > tr:has(td[data-label="Message"]:has-text("${message}"))`,

    createBannerHeader: 'h1:has-text("Create banner")',

    createBannerMessageInput: 'div#message iframe[title="Rich Text Area"]',

    createBannerUrlPathInput: "input#url_path",

    createBannerSubmitButton: 'button[type="submit"][form="admin-form"]',

    findBannerOnSite: (message: string) =>
      `header.theme.header > div.ui.message.inv-banner > div.ui.container > :has-text("${message}")`,
  },

  // ---------------------------- FOOTER ----------------------------

  /**
   * Locators for the Footer section.
   * Contains language selector elements.
   */
  footer: {
    /** Dropdown to select language */
    languageSelector: '.language-selector, [data-bs-toggle="dropdown"].language',

    /** Option inside the language selector dropdown */
    languageOption: ".language-selector a, .dropdown-menu a[data-locale]",

    /** Fallback links for a specific locale, if the option text doesn't name it. */
    languageLinkByLocale: (locale: string) =>
      `[href*="ln=${locale}"], [data-locale="${locale}"]`,
  },
};
