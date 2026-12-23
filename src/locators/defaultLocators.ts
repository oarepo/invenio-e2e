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
    /**
     * Heading of an error page: 403, 404, 410 (the tombstone), … and the
     * administration's "Access denied". Check the response status too, the heading is
     * the same element on every error page.
     */
    errorHeading: ".error-page h1, h1:has(> i.bolt.icon)",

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
    logoutMenuItem: '#user-profile-menu a[role="menuitem"][href^="/logout"]',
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

    /**
     * The "New Upload" menu item of a model in the Quick Create dropdown.
     * @param href Its link: the model's `uiBaseUrl` + "/uploads/new".
     */
    newUploadMenuItem: (href: string) => `a[role="menuitem"][href="${href}"]:visible`,

    /**
     * The shown slide of the featured communities carousel, if it is the community's.
     * @param slug Community slug (identifier).
     */
    featuredCommunity: (slug: string) =>
      `#communities-carousel .item.carousel a.header[href*="/communities/${slug}/"]`,

    /** The "next slide" arrow of the featured communities carousel. */
    featuredNextButton: "#communities-carousel i.carousel-arrow.right",
  },

  // ------------------------ SEARCH PAGE ------------------------

  /**
   * Locators for the Search Results Page.
   * Includes selectors for result containers and elements displaying search output.
   */
  searchPage: {
    searchResultList: "[data-invenio-search-config] section",

    /** The results list (the desktop copy). */
    resultsList: ".ui.divided.items:visible",

    /**
     * The results list when it has exactly `n` results on the page (see
     * `communityDetailPage.resultsCount`).
     * @param n Expected number of results (at least 1).
     */
    resultsCount: (n: number) =>
      `.ui.divided.items:visible:has(> .item:nth-child(${n})):not(:has(> .item:nth-child(${n + 1})))`,

    /**
     * A facet checkbox (the visible copy of the mobile/desktop facets).
     * @param key The facet value, e.g. "image" (resource type) or "open" (access status).
     */
    filterCheckbox: (key: string) =>
      `.ui.checkbox:has(> input[value="${key}"]):visible`,

    /**
     * A page number in the pagination.
     * @param page The page number.
     */
    pageLink: (page: number) =>
      `.pagination:visible a[type="pageItem"][value="${page}"]`,

    /** The "no matches" message with its "Start over" button (InvenioRDM's EmptyResults). */
    emptyResults:
      ".ui.grid:has(> .centered.row > .column > h2.ui.header):has(button.ui.primary)",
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
    metadataOnlyCheckbox: ".file-uploader div.ui.checkbox",

    /** Selector for the resource type dropdown. */
    resourceTypeDropdown: '[name="metadata.resource_type"]',

    /** Selector for the "Add creator" button. */
    addCreatorButton:
      '.field:has(> label[for="metadata.creators"]) button:has(> i.add.icon)',

    /** Selector for the creator’s family name input. */
    familyNameField: 'input[name="person_or_org.family_name"]',

    /** Selector for the creator’s given name input. */
    givenNameField: 'input[name="person_or_org.given_name"]',

    /** Selector for the "Save" button in the Add Creator modal. */
    saveAddCreatorButton: 'button[name="submit"].ui.primary.button',

    /** Selector for the publication date input field. */
    publicationDateField: "input#metadata\\.publication_date",

    // Optional metadata fields --------------------------------------------------------

    /**
     * A field of the form by its Formik path (the field that holds its label).
     * @param path Formik path, e.g. "metadata.dates".
     */
    field: (path: string) => `.field:has(> label[for="${path}"])`,

    /**
     * A button of a field, by its text (e.g. "Add date", "Add custom").
     * @param path Formik path of the field.
     * @param text What the button says, in English.
     */
    fieldButton: (path: string, text: string) =>
      `.field:has(> label[for="${path}"]) button:text-is("${text}")`,

    /**
     * An input by its id, the Formik path, e.g. "metadata.dates.0.date".
     * @param path Formik path.
     */
    input: (path: string) => `[id="${path}"]`,

    /**
     * A dropdown by its name, the Formik path, e.g. "metadata.dates.0.type".
     * @param path Formik path.
     */
    dropdown: (path: string) => `[role="combobox"][name="${path}"]`,

    /** An option of a dropdown. */
    dropdownOption: '[role="option"]',

    /** The rich text editor's frame of a field, e.g. "metadata.description". */
    editor: (path: string) => `.field:has(> label[for="${path}"]) iframe`,

    /** The "Add contributor" button (not "from file"). */
    addContributorButton:
      '.field:has(> label[for="metadata.contributors"]) button:has(> i.add.icon)',

    /** An open dialog of the form (contributor, license, funding). */
    modal: ".ui.modal",

    /** The search input of the "Add standard license" dialog. */
    licenseSearch: ".ui.modal input[type=text]",

    /**
     * A license in the "Add standard license" dialog.
     * @param title E.g. "Creative Commons Attribution Share Alike 4.0 International".
     */
    licenseItem: (title: string) =>
      `.ui.modal .license-item:has(.header:text-is("${title}")) .header`,

    /**
     * The primary button of an open dialog, by its text ("Add license", "Add", "Save").
     * @param text What the button says, in English.
     */
    modalButton: (text: string) => `.ui.modal button.primary:text-is("${text}")`,

    /**
     * Returns a selector for an uploaded file by its filename.
     * @param filename Name of the uploaded file.
     * @returns Selector for the uploaded file element.
     */
    // older versions: Uppy dashboard item; newer: files table row with the checksum
    // (shown once the upload is committed)
    uploadedFile: (filename: string) =>
      `.uppy-Dashboard-Item-name:has-text("${filename}"), tr:has(a:text-is("${filename}")):has-text("md5:")`,

    /** The "Import files" button of a new version's draft (files of the previous version). */
    importFilesButton: "button:has(> i.sync.icon)",

    /** Selector for the "Save draft" button. */
    saveDraftButton: 'button[name="save"]',

    /** Selector for the "Publish" button. */
    publishButton: '#rdm-deposit-form .deposit-sidebar button[name="publish"]',

    /** The "Publish" button in the confirmation dialog. */
    confirmPublishButton: '.ui.modal button[name="publish"]',

    /** The button of a draft with a community: "Submit for review" or "Publish to community". */
    submitReviewButton:
      '#rdm-deposit-form .deposit-sidebar button[name="SubmitReview"]',

    /** An unticked (required) checkbox of the submit-for-review dialog. */
    submitReviewCheckbox: ".ui.modal .ui.checkbox:not(.checked)",

    /** The confirm button of the submit-for-review dialog. */
    confirmSubmitReviewButton: '.ui.modal button[name="submitReview"]',

    /** Selector for the "Edit" button. */
    editButton: "#recordManagement button.warning:has(> i.edit.icon)",

    /** The (hidden) file input of the deposit form's file uploader. */
    fileInput: 'input[type="file"]',

    /** The "Delete" (draft) button in the deposit form. */
    deleteButton:
      "#rdm-deposit-form .deposit-sidebar button.negative:has(> i.trash.icon)",

    /** The confirmation button inside the delete modal. */
    confirmDeleteButton: ".ui.modal button.negative:has(> i.trash.icon)",

    /** Option text inside the open resource type dropdown. */
    resourceTypeOptionText: '[role="option"] .text',

    /** Selector for the "Preview" button. */
    previewButton: '#rdm-deposit-form .deposit-sidebar button[name="preview"]',

    // Community selection modal

    /** Any validation error in the deposit form (field, message box or pointing label). */
    validationErrors:
      ".field.error, div.ui.error.message, .ui.pointing.red.basic.label",

    /** The form's feedback after a successful save (with or without validation warnings). */
    saveFeedback: "#info-feedback-div, #positive-feedback-div, #warning-feedback-div",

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
    saveDraftInfoMessage: ".ui.info.manage.message:has(i.eye.icon)",

    /** Selector for the informational message showing draft versions. */
    saveDraftVersionsInfoMessage:
      "#record-versions .message, .ui.info.message.no-border-radius.m-0",

    /** Rows of the uploaded files table. */
    uploadedFilesRows: "table.ui.striped.table.files.fluid.open tbody tr",

    /**
     * The record's resource type (a search link with its id).
     * @param id Resource type id, e.g. "dataset".
     */
    resourceType: (id: string) =>
      `#record-info a[href*="f=resource_type%3A"][href$="%3A${id}"]`,

    /** Selector for the list of creators of the record. */
    creator: "#creatibutors ul.creatibutors li .creatibutor-name",

    /** Label indicating the record is metadata-only (no files available). */
    metadataOnlyLabel: "#record-info span.access-status.metadata-only",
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
    pageTitle: ".page-subheader h1.ui.header",

    /** First community card displayed on the page. */
    firstCommunityCard: 'a.ui.fluid.card[href^="/communities/"]',

    /** Tab to view records of a selected community. */
    recordsTab: '.page-subheader.menu a.item.active[href$="/records"]',

    /** Search input field for communities. */
    searchField: 'input[name="q"]',

    /** Button to perform the search action. */
    searchButton: 'button[type="submit"]',

    /** Link element for the community name. */
    communityNameLink:
      'a.ui.fluid.card[href^="/communities/"] div.content > div.header',

    /** A community in the communities list. */
    communityItem: ".community-list .community-item",

    /**
     * Card of a community in the "New communities" list of the communities front page.
     * @param slug Community slug (identifier).
     */
    newCommunityCard: (slug: string) =>
      `#new-communities a.ui.fluid.card[href="/communities/${slug}"]`,
  },

  // ------------------------ COMMUNITY SEARCH PAGE ------------------------

  /**
   * Locators for the Community Search Page section.
   * Contains selectors for sorting dropdowns and options in the search results.
   */
  communitySearchPage: {
    /** Dropdown to sort community search results. */
    sortDropdown: "#main div.ui.selection.dropdown:visible",

    /**
     * Returns a selector for a sort option by its position (the options have no key in
     * the DOM; the order is the search config's `sortOptions`, see `searchConfig`).
     * @param index Position of the option.
     * @returns Selector for the sort option element.
     */
    sortOption: (index: number) =>
      `#main div.ui.selection.dropdown:visible [role="option"] >> nth=${index}`,

    /** Selector for the currently selected sort option. */
    sortOptionSelected:
      '#main div.ui.selection.dropdown:visible [role="option"][aria-checked="true"]',

    /** The element with the search app's config (`data-invenio-search-config`). */
    searchConfig: "[data-invenio-search-config]",

    /** Title link of a community in the search results (the desktop copy). */
    resultTitle: ".community-item.computer.tablet.only a.header",

    /**
     * A facet checkbox (facets are rendered twice, for mobile and desktop: the visible one).
     * @param key The facet value, e.g. "restricted" (visibility).
     */
    filterCheckbox: (key: string) =>
      `.ui.checkbox:has(> input[value="${key}"]):visible`,
  },

  // ------------------------ COMMUNITY DETAIL PAGE ------------------------

  /**
   * Locators for the Community Detail Page section.
   * Contains navigation tabs, fields, buttons, and verification elements for community details.
   */
  communityDetailPage: {
    // Navigation ----------------------------------

    /** Selector for the "Closed Requests" button */
    closedRequestsButton: "button.request-search-filter:nth-child(2)",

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
     * @param role Role id (reader, curator, manager, owner).
     */
    inviteRoleRadio: (role: string) =>
      `[role="dialog"] input[name="membersRoles"][value="${role}"] + label`,

    /**
     * Returns selector for a community visibility radio option (Settings → Privileges),
     * by its icon: the inputs' `value` is the current form value, not the option's.
     * @param visibility "public" or "restricted".
     */
    visibilityOption: (visibility: "public" | "restricted") =>
      `.invenio-radio-field:has(input[name="access.visibility"]) label:has(i.${
        visibility === "public" ? "group" : "lock"
      }.icon)`,

    memberDropdownInput:
      "#members-users-tab-panel .ui.multiple.search.selection.dropdown input.search",
    memberSuggestion: (email: string) => `div.visible.menu .item:has-text("${email}")`,

    /** Row of an invitation; the list shows full names. */
    invitationRow: (nameOrEmail: string) => `tr:has(td:has-text("${nameOrEmail}"))`,

    /** The role dropdown of an invitation (inside `invitationRow`). */
    invitationRoleDropdown: '[role="listbox"]',

    /** The options of the role dropdown, in the order of `rolesCanInvite`. */
    invitationRoleOption: '[role="option"]',

    /** The cancel button of an invitation (inside `invitationRow`). */
    invitationCancelButton: "button:has(> i.cancel.icon)",

    /** The element whose data attribute lists the roles the user may invite with. */
    rolesCanInvite: "[data-communities-roles-can-invite]",

    /** Row of a member; the list shows full names. */
    memberRow: (nameOrEmail: string) => `tbody tr:has-text("${nameOrEmail}")`,

    /** The loaded members list: its rows, or the "no members" message. */
    membersLoaded: "tbody tr, .ui.placeholder.segment",

    memberRemoveButtonInRow: (nameOrEmail: string) =>
      `tbody tr:has-text("${nameOrEmail}") button:has(i.user.delete.icon)`,

    /**
     * A facet checkbox of the records search (facets are rendered twice, for mobile
     * and desktop: the visible one).
     * @param key The facet value, e.g. "image" (resource type) or "embargoed" (access status).
     */
    filterCheckbox: (key: string) =>
      `.ui.checkbox:has(> input[value="${key}"]):visible`,

    // Requests / moderation
    acceptAndPublishConfirmButton:
      ".ui.modal .actions button.ui.positive.button:has(i.checkmark.icon)",

    /**
     * A request in the requests list (the desktop copy; the mobile one is in the DOM too).
     * @param title Text in the request's title (the record's title).
     */
    requestItem: (title: string) =>
      `#communities-request-search-root .item.computer.tablet.only:has-text("${title}")`,
    /** A request in the (closed) requests list. */
    closedRequestsResults:
      "#communities-request-search-root .item.computer.tablet.only a.header-link",

    // Review policy
    submissionReviewPolicyRadio: (index: number) =>
      `#submission_policy-panel .radio.checkbox >> nth=${index - 1}`,

    /** Message shown when a community has no (visible) records. */
    communityNoRecordsMessage: '.ui.secondary.segment:has(a[href="/help/search"])',

    // Buttons ----------------------------------

    /** Button to save changes */
    saveButton: "button.ui.icon.primary.left.labeled.button",

    /** Button to trigger community deletion */
    deleteCommunityButton: "#delete-community-button",

    /** Button to permanently delete the community */
    permanentlyDeleteButton: "#warning-modal .actions button.ui.negative.button",

    /**
     * The "Accept and publish" button of a request in the requests list.
     * @param title Text in the request's title (the record's title).
     */
    acceptAndPublishButton: (title: string) =>
      `#communities-request-search-root .item.computer.tablet.only:has-text("${title}") button.ui.positive.button:has(i.checkmark.icon)`,

    /** Button to open the invite members modal */
    inviteButton: "button.ui.tiny.compact.fluid.icon.positive.left.labeled",

    /** Button to confirm inviting members (not the disabled "Add" of an inactive Groups tab) */
    inviteConfirmButton:
      ".ui.modal .actions button.ui.primary.button:not(.disabled):has(i.checkmark.icon)",

    /** Button to leave the community */
    leaveButton: "button.ui.tiny.compact.fluid.icon.negative.left.labeled.button",

    /** Button to save privilege changes */
    saveButtonPrivileges: "button.ui.icon.primary.toggle.left.labeled.button",

    /** Slider to view all record versions */
    viewAllVersionsSlider:
      '.ui.toggle.checkbox:has(> input[name="versions-toggle"]):visible',

    leaveConfirmButton: ".ui.modal .actions button.negative:has(i.log.out.icon)",
    removeConfirmButton: ".ui.modal .actions button.negative:has(i.user.delete.icon)",

    // Verification ----------------------------------

    /**
     * Returns a selector for a community member based on email
     * @param email Email of the member
     * @returns Selector for the member element
     */

    /** Label indicating the current user */
    youLabel: "tbody .ui.tiny.label.primary",

    /** Text content of the curation policy */
    curationPolicyText: ".ui.text.container.rich-input-content.rel-m-2.rel-pt-1",

    /** Text content of the "About" section */
    aboutText: ".ui.text.container.rel-m-2.rel-pt-1",

    /** Message shown when leaving a community */
    leaveCommunityMessage: '//div[@class="ui placeholder center aligned segment"]',

    /**
     * Returns selector for the results list when it has exactly `n` results (on the
     * page: up to the page size). Counts the items, not the "N results found" label,
     * whose container differs between InvenioRDM versions.
     * @param n Expected number of results (at least 1).
     */
    resultsCount: (n: number) =>
      `.ui.divided.items:has(> .item:nth-child(${n})):not(:has(> .item:nth-child(${n + 1})))`,

    // Membership requests ----------------------------------

    /** "Request Membership" button in the community header (a non-member, open policy). */
    requestMembershipButton: 'button[name="request-membership"]',

    /** The message field of the "Request Membership" dialog. */
    membershipMessageField: '.ui.modal textarea[name="message"]',

    /** The dialog's button that sends the request. */
    membershipSubmitButton: ".ui.modal .actions button.positive.primary",

    /**
     * A request in Members → Membership Requests.
     * @param name Full name of the user who asks.
     */
    membershipRequestRow: (name: string) =>
      `tr.community-member-item:has(a:text-is("${name}"))`,

    /**
     * The accept or decline button of a `membershipRequestRow`.
     * @param action Which button.
     */
    membershipRequestButton: (action: "accept" | "decline") =>
      action === "accept"
        ? "button.positive:has(> i.checkmark.icon)"
        : "button.negative:has(> i.cancel.icon)",

    // Subcommunities ----------------------------------

    /** "Add sub-community" button in the header of a community that allows children. */
    addSubcommunityButton:
      'a.ui.button[href$="/subcommunities/new"]:has(> i.sitemap.icon)',

    /** "Do you already have an existing community?" - Yes (the other option is No). */
    existingCommunityRadio:
      '.fields > .invenio-radio-field:first-child:has(input[name="metadata.hasCommunity"]) label',

    /** Search dropdown of the user's communities, for joining with an existing one. */
    existingCommunityPicker: 'div[name="metadata.community"]',

    /** Name and identifier of a new subcommunity. */
    subcommunityNameField: 'input[name="metadata.title"]',
    subcommunityIdentifierField: 'input[name="metadata.slug"]',

    /** Button that creates the subcommunity or sends the request to join. */
    subcommunitySubmitButton:
      "form.communities-creation button.positive:has(> i.plus.icon)",

    /**
     * The "Part of <parent>" link in the header of a subcommunity.
     * @param slug Identifier of the parent community.
     */
    parentCommunityLink: (slug: string) =>
      `.community-header a[href^="/communities/${slug}"]`,

    /**
     * A subcommunity's card on the parent's browse page (`/browse`).
     * @param slug Identifier of the subcommunity.
     */
    subcommunityCard: (slug: string) =>
      `#subcommunities-container a.ui.fluid.card[href^="/communities/${slug}"]`,

    /**
     * A subcommunity in the list of `/browse/subcommunities` (the desktop copy).
     * @param slug Identifier of the subcommunity.
     */
    subcommunityItem: (slug: string) =>
      `#communities-search .item.community-item.computer a.header[href*="/communities/${slug}/"]`,

    // Collections ---------------------------------

    /** "New section" (collection tree) on `/settings/collections`. */
    newCollectionTreeButton:
      "#invenio-collections-app > .ui.grid > .row:first-child button.positive",

    /**
     * A section (collection tree) on `/settings/collections`.
     * @param title Section name as shown in its header.
     */
    collectionTreeSection: (title: string) =>
      `.collection-tree-section:has(h2.category-header:text-is("${title}"))`,

    /** "New collection" inside a `collectionTreeSection`. */
    newCollectionButton: "button.positive:has(> i.plus.icon)",

    /** The expand/collapse chevron inside a `collectionTreeSection`. */
    collectionTreeToggle: "i.category-toggle",

    /** Title field of the section or collection dialog. */
    collectionTitleField: '.ui.modal input[name="title"]',

    /** Slug field of the section or collection dialog. */
    collectionSlugField: '.ui.modal input[name="slug"]',

    /** Search query field of the collection dialog. */
    collectionQueryField: ".ui.modal input#search_query",

    /** "Save" of the section or collection dialog. */
    collectionSaveButton: ".ui.modal .actions button.primary",

    /**
     * A collection on `/settings/collections` (in an expanded section).
     * @param title Collection name as shown in the list.
     */
    collectionSettingsItem: (title: string) =>
      `.collection-browse-card .collection-title:text-is("${title}")`,

    /**
     * A collection link on the community's browse page.
     * @param treeSlug Identifier of the section (collection tree).
     * @param slug Identifier of the collection.
     */
    collectionLink: (treeSlug: string, slug: string) =>
      `a[href$="/collections/${treeSlug}/${slug}"]`,

    /**
     * A record in the results of a collection page.
     * @param recordId Identifier of the record.
     */
    collectionRecord: (recordId: string) =>
      `#collection-search a[href$="/records/${recordId}"]`,

    /** The current user's member visibility dropdown (options: public, hidden). */
    myVisibilityDropdown:
      'tbody tr:has(.ui.tiny.label.primary) td:nth-child(3) div[role="listbox"]',

    /**
     * An option of `myVisibilityDropdown`, by position (only labels are in the DOM).
     * @param visibility "public" (first) or "hidden".
     */
    myVisibilityOption: (visibility: "public" | "hidden") =>
      `tbody tr:has(.ui.tiny.label.primary) td:nth-child(3) div[role="listbox"] [role="option"] >> nth=${
        visibility === "public" ? 0 : 1
      }`,
  },

  // ------------------------ MY DASHBOARD PAGE ------------------------

  /**
   * Locators for the My Dashboard Page section.
   * Contains navigation links, action buttons, and verification selectors.
   */
  myDashboardPage: {
    // Navigation ----------------------------------

    /** Link to the user's requests page */
    requestsLink: '.ui.secondary.pointing.menu a.item[href$="/me/requests"]',

    /** First record detail link */
    firstRecordDetail: "a.truncate-lines-2",

    /** First community card element */
    firstCommunityCard: 'a.ui.fluid.card[href^="/communities/"]',

    // Buttons ----------------------------------

    /**
     * A request in the requests list (the desktop copy; the mobile one is in the DOM too).
     * @param title Text in the request's title, e.g. the community's title.
     */
    requestItem: (title: string) => `.item.computer.tablet.only:has-text("${title}")`,

    /** The accept button of a request (inside `requestItem`). */
    acceptButton: ".right.floated button.ui.positive.button:has(> i.checkmark.icon)",

    /** The decline button of a request (inside `requestItem`). */
    declineButton: ".right.floated button.ui.negative.button:has(> i.cancel.icon)",

    /** Button to confirm accepting a request */
    acceptConfirmButton:
      "#accept .actions > button.ui.positive.button:has(> i.checkmark.icon)",

    /** Button to confirm declining a request */
    declineConfirmButton:
      "#decline .actions > button.ui.negative.button:has(> i.cancel.icon)",

    // Request detail page (/me/requests/<id>) ----------------------------------

    /** The comment editor's frame. */
    requestCommentEditor: ".timeline-comment-editor-container iframe",

    /** The button that posts a comment. */
    requestCommentButton: "button.positive:has(> i.send.icon)",

    /**
     * A comment in the request's timeline.
     * @param text A part of the comment's text.
     */
    requestComment: (text: string) =>
      `.requests-event-item .text.extra:has-text("${text}")`,

    /**
     * The button of a request action (before its dialog is open).
     * @param action "decline" or "cancel".
     */
    requestActionButton: (action: "decline" | "cancel") =>
      action === "decline"
        ? "button.negative:has(> i.cancel.icon)"
        : "button:not(.positive):not(.negative):has(> i.cancel.icon)",

    /** The comment editor's frame in the dialog of a request action. */
    requestActionEditor: ".ui.modal iframe",

    /** The button that confirms declining or cancelling a request in its dialog. */
    requestActionConfirmButton:
      ".ui.modal .actions button.negative:has(> i.cancel.icon)",

    /** Toggle button for version view */
    versionsToggle:
      '.ui.toggle.checkbox:has(input[name="versions-toggle"]) > label >> visible=true',

    // Verification ----------------------------------

    /** Returns selector for record by title text. */
    recordTitle: (title: string) => `text=${title}`,

    /** The loaded uploads list: its items, or the "Make your first upload!" message. */
    uploadsLoaded: ".ui.divided.items, .ui.placeholder.segment",

    /** The search field of a dashboard tab (uploads, communities, requests; rendered twice). */
    searchField:
      '#main .ui.fluid.action.input:has(> button.search) > input[type="text"]',

    /** The "Closed" filter of the requests tab (rendered twice). */
    closedRequestsButton: "button.request-search-filter:nth-child(2)",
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

    /** The tombstone of a deleted record (reason, removed by, note, date). */
    tombstone: ".error-page .ui.message",

    /** Selector for the citation text container (Citation section). */
    citationText: '//div[@id="citation-text"]/div[text()]',

    /** Input for selecting a user to share with (Share modal). */
    shareUserInput: '[role="dialog"] input.search',

    // Suggestion row - tune this based on actual markup in your instance
    shareUserSuggestion: (email: string) =>
      `[role="dialog"] [role="option"]:has-text("${email}")`,

    // Buttons ----------------------------------

    /** Selector for the "Edit" button in the record management panel. */
    editButton: "#recordManagement button.ui.warning.button:has(> i.edit.icon)",

    /** Selector for the "New version" button in the record management panel. */
    newVersionButton: "#recordManagement button.ui.positive.button:has(> i.tag.icon)",

    /** Selector for the "Share" button in the record management panel. */
    shareButton:
      "#recordManagement button.ui.primary.button:has(> i.share.square.icon)",

    /** Opens "Add people" section in Share dialog. */
    addPeopleButton:
      ".record-share-modal th button.ui.positive.button:has(> i.plus.icon)",

    /** Confirms adding user to share list (Share modal). */
    shareAddButton:
      ".ui.modal:not(.record-share-modal) .actions button.ui.primary.button:has(> i.plus.icon)",

    /** Selector for the export selection dropdown trigger. */
    exportSelectionDropdown: "#recordExportDownload .ui.selection.dropdown",

    /** Selector for the "Export" button which starts file download. */
    exportButton: '#recordExportDownload a.ui.button[href*="/export/"]',

    /** The export dropdown's container; `data-formats` lists the formats in order. */
    exportFormats: "#recordExportDownload",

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

    /**
     * Returns selector for a citation style option by position (the options have no
     * key in the DOM; `citationStyles` lists them in order).
     * @param index Position of the option.
     */
    citationStyleOption: (index: number) =>
      `.ui.selection.dropdown.citation-dropdown .menu > [role="option"] >> nth=${index}`,

    /** The citation's container; `data-styles` lists the styles in order. */
    citationStyles: "#recordCitation",

    /** The selected citation style option. */
    citationSelectedOption:
      '.ui.selection.dropdown.citation-dropdown .menu > [role="option"][aria-checked="true"]',

    /**
     * Returns selector for an export format option by position (see `exportFormats`).
     * @param index Position of the option.
     * @returns Selector for the export format option.
     */
    exportFormatOption: (index: number) =>
      `#recordExportDownload [role="option"] >> nth=${index}`,

    /**
     * Returns selector for share permission radio option in the "Add people" dialog.
     * @param permission Permission id ("view", "preview", "edit", "manage").
     */
    sharePermissionRadio: (permission: string) =>
      `.ui.modal:not(.record-share-modal) .ui.radio.checkbox:has(input[name="membersRoles"][value="${permission}"]) > label`,

    /**
     * Returns selector for a share access row; the list shows full names.
     * @param nameOrEmail User's full name or email.
     */
    shareRow: (nameOrEmail: string) => `tr:has-text("${nameOrEmail}")`,

    /**
     * A tab of the Share dialog, by its icon.
     * @param icon "user" (people), "users" (groups), "linkify" (links), "cog" (settings).
     */
    shareTab: (icon: string) => `.record-share-modal .menu .item:has(> i.${icon}.icon)`,

    /**
     * A checkbox of the Share dialog's settings, by its input's name.
     * @param name "allow_user_requests" or "allow_guest_requests".
     */
    shareSettingCheckbox: (name: string) =>
      `.record-share-modal .checkbox:has(> input[name="${name}"])`,

    /** "Save" of the Share dialog's settings. */
    shareSettingsSaveButton:
      ".record-share-modal .actions button.primary:has(> i.checkmark.icon)",

    /**
     * A file's row in the record's files table (open or restricted).
     * @param filename E.g. "Anon.jpg".
     */
    fileRow: (filename: string) => `table.files tbody tr:has(a:text-is("${filename}"))`,

    /** "Create a new link" in the Share dialog's links tab. */
    shareCreateLinkButton:
      ".record-share-modal button.positive:has(> i.code.branch.icon)",

    /**
     * A field of the "Request access" form.
     * @param name "message", or for guests "email" and "full_name".
     */
    accessRequestField: (name: string) =>
      `form:has(input[name="consent_to_share_personal_data"]) [name="${name}"]`,

    /** The consent checkbox of the "Request access" form. */
    accessRequestConsent:
      '.checkbox:has(> input[name="consent_to_share_personal_data"]) > label',

    /** The submit button of the "Request access" form. */
    accessRequestButton: "button:has(> i.unlock.alternate.icon)",

    /** The dialog a guest gets after requesting access: confirm the email address. */
    accessRequestEmailDialog: ".ui.modal",

    // Navigation ----------------------------------

    /** Selector for the "Version v1" link in Versions section. */
    versionV1Link: '#record-versions div.item a.text-break:text-matches("v1$")',

    // Verification ----------------------------------

    /** Selector for active Version v2 label in Versions list. */
    versionV2ActiveLabel:
      '#record-versions div.item.version.active span.text-break:text-matches("v2$")',

    /** Selector for the Version v1 label on the record page header. */
    versionV1HeaderLabel: '#record-info span.label.text-muted:text-matches("v1$")',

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
    dashboardHeader: ".ui.container.dashboard .dashboard-header h1",

    // Banners section ----------------------------------

    /** Link to the Banners section in the administration sidebar. */
    bannersSectionLink: '#admin-side-menu a.item[href$="/administration/banners"]',

    /** Header element for the Banners section. */
    bannersSectionHeader:
      "#admin-main-content:has(#invenio-search-config) h1.ui.header",

    /** Link to create a new banner. */
    createBannerLink: '#admin-main-content a.ui.button[href$="/banners/create"]',

    bannersSearchResultsSection: "#invenio-search-config section:has(table.ui.table)",

    bannersSearchResultsRows: "table > tbody > tr",

    searchBannerRow: (message: string) => `table > tbody > tr:has-text("${message}")`,

    createBannerHeader: "#invenio-administration-create-root form#admin-form",

    createBannerMessageInput: "div#message iframe",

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
