import { merge } from "ts-deepmerge";

import { locators as defaultLocators } from "./defaultLocators";

/*
 * The locator types are interfaces, so that a repository can add its own locators by
 * declaration merging (see the README, "Adding locators"):
 *
 *   declare module "@inveniosoftware/invenio-e2e" {
 *     interface UploadPageLocators { tab: (name: string) => string } // to a section
 *     interface Locators { myPage: { something: string } }           // a new section
 *   }
 *
 * Interfaces merge only at the top level, so every section has its own named
 * interface. A new section in `defaultLocators.ts` needs one here too.
 */

type Defaults = typeof defaultLocators;
// interfaces can only extend named types
type DefaultGlobal = Defaults["global"];
type DefaultHeader = Defaults["header"];
type DefaultHomePage = Defaults["homePage"];
type DefaultSearchPage = Defaults["searchPage"];
type DefaultUploadPage = Defaults["uploadPage"];
type DefaultPreviewPage = Defaults["previewPage"];
type DefaultNewCommunityPage = Defaults["newCommunityPage"];
type DefaultCommunitiesPage = Defaults["communitiesPage"];
type DefaultCommunitySearchPage = Defaults["communitySearchPage"];
type DefaultCommunityDetailPage = Defaults["communityDetailPage"];
type DefaultMyDashboardPage = Defaults["myDashboardPage"];
type DefaultRecordDetailPage = Defaults["recordDetailPage"];
type DefaultLoginPage = Defaults["loginPage"];
type DefaultAdministrationPage = Defaults["administrationPage"];
type DefaultFooter = Defaults["footer"];

/* eslint-disable @typescript-eslint/no-empty-object-type -- empty on purpose: open for declaration merging */
export interface GlobalLocators extends DefaultGlobal {}
export interface HeaderLocators extends DefaultHeader {}
export interface HomePageLocators extends DefaultHomePage {}
export interface SearchPageLocators extends DefaultSearchPage {}
/** used by `DepositPage` */
export interface UploadPageLocators extends DefaultUploadPage {}
export interface PreviewPageLocators extends DefaultPreviewPage {}
export interface NewCommunityPageLocators extends DefaultNewCommunityPage {}
export interface CommunitiesPageLocators extends DefaultCommunitiesPage {}
export interface CommunitySearchPageLocators extends DefaultCommunitySearchPage {}
export interface CommunityDetailPageLocators extends DefaultCommunityDetailPage {}
export interface MyDashboardPageLocators extends DefaultMyDashboardPage {}
export interface RecordDetailPageLocators extends DefaultRecordDetailPage {}
export interface LoginPageLocators extends DefaultLoginPage {}
export interface AdministrationPageLocators extends DefaultAdministrationPage {}
export interface FooterLocators extends DefaultFooter {}
/* eslint-enable @typescript-eslint/no-empty-object-type */

/**
 * All locators, by section. A repository adds its own with `declare module`
 * (top-level `Locators` for a new section, `XxxLocators` to add to a section)
 * and provides their values with `updateLocators`.
 */
export interface Locators {
  global: GlobalLocators;
  header: HeaderLocators;
  homePage: HomePageLocators;
  searchPage: SearchPageLocators;
  uploadPage: UploadPageLocators;
  previewPage: PreviewPageLocators;
  newCommunityPage: NewCommunityPageLocators;
  communitiesPage: CommunitiesPageLocators;
  communitySearchPage: CommunitySearchPageLocators;
  communityDetailPage: CommunityDetailPageLocators;
  myDashboardPage: MyDashboardPageLocators;
  recordDetailPage: RecordDetailPageLocators;
  loginPage: LoginPageLocators;
  administrationPage: AdministrationPageLocators;
  footer: FooterLocators;
}

/**
 * The default locators. Typed as `Locators`: the locators a repository declares
 * are added at run time by `updateLocators`.
 */
// eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- needed once a repository declares more locators
export const locators = defaultLocators as Locators;

/** Changed and new locators: any part of `Locators`, at any depth. */
export type LocatorOverrides = {
  [K in keyof Locators]?: Partial<Locators[K]>;
};

/**
 * The `locators` fixture with the repository's locators deep-merged over the
 * defaults:
 *
 * ```typescript
 * export const test = invenio_test.extend({
 *   locators: updateLocators(myLocators),
 * });
 * ```
 *
 * New locators must also be declared (`declare module`, see `Locators`), which
 * types them here and in every page.
 * @param overrides The changed and new locators.
 * @returns The `locators` fixture.
 */
export function updateLocators(
  overrides: LocatorOverrides
): (
  params: { locators: Locators },
  use: (r: Locators) => Promise<void>
) => Promise<void> {
  return async ({ locators: origLocators }, use) => {
    const merged: unknown = merge(origLocators, overrides as object);
    await use(merged as Locators);
  };
}
