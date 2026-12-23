import { AdministrationPage } from "./administrationPage";
import { BasePage } from "./basePage";
import { CommunitiesPage } from "./communitiesPage";
import { CommunityDetailPage } from "./communityDetailPage";
import { CommunitySearchPage } from "./communitySearchPage";
import { DepositPage } from "./depositPage";
import { HomePage } from "./homePage";
import { LoginPage } from "./loginPage";
import { MyDashboardPage } from "./myDashboardPage";
import { NewCommunityPage } from "./newCommunityPage";
import { PreviewPage } from "./previewPage";
import { RecordDetailPage } from "./recordDetailPage";
import { SearchPage } from "./searchPage";

/**
 * Re-export the core and specific pages of the application.
 * Allows convenient import of pages from a single location.
 */
export { BasePage, type PageParams } from "./basePage";
export { HomePage } from "./homePage";
export { SearchPage } from "./searchPage";
export { DepositPage } from "./depositPage";
export { PreviewPage } from "./previewPage";
export { LoginPage } from "./loginPage";
export { CommunitiesPage } from "./communitiesPage";
export { CommunityDetailPage, type CommunitySection } from "./communityDetailPage";
export { CommunitySearchPage } from "./communitySearchPage";
export { MyDashboardPage } from "./myDashboardPage";
export { NewCommunityPage } from "./newCommunityPage";
export { RecordDetailPage } from "./recordDetailPage";
export { AdministrationPage } from "./administrationPage";

/**
 * All available pages, by fixture name. An interface, so a repository can add its
 * own pages: `declare module "@inveniosoftware/invenio-e2e" { interface AllPages { myPage: MyPage } }`.
 */
export interface AllPages {
  homePage: HomePage;
  searchPage: SearchPage;
  loginPage: LoginPage;
  communitiesPage: CommunitiesPage;
  communityDetailPage: CommunityDetailPage;
  communitySearchPage: CommunitySearchPage;
  myDashboardPage: MyDashboardPage;
  newCommunityPage: NewCommunityPage;
  depositPage: DepositPage;
  previewPage: PreviewPage;
  recordDetailPage: RecordDetailPage;
  administrationPage: AdministrationPage;
}

export type AllPagesKeys = Extract<keyof AllPages, string>;

/** Page classes by fixture name; each is checked against its `AllPages` entry. */
export type PageClasses = {
  [K in AllPagesKeys]?: new (
    ...args: ConstructorParameters<typeof BasePage>
  ) => AllPages[K];
};

/**
 * The page classes of this package (the default of the `pages` fixture). Each entry
 * is checked against `AllPages`; add a new page to both.
 */
export const defaultPages = {
  homePage: HomePage,
  searchPage: SearchPage,
  loginPage: LoginPage,
  communitiesPage: CommunitiesPage,
  communityDetailPage: CommunityDetailPage,
  communitySearchPage: CommunitySearchPage,
  myDashboardPage: MyDashboardPage,
  newCommunityPage: NewCommunityPage,
  depositPage: DepositPage,
  previewPage: PreviewPage,
  recordDetailPage: RecordDetailPage,
  administrationPage: AdministrationPage,
} satisfies PageClasses;
