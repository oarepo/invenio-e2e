// config
export { appConfig, AppConfig, skipTitles } from "./config";

// types
export * from "./types";

// test runner
export { test, registerPages, defaultDepositionData, Mailbox } from "./fixtures";
export type {
  InvenioTest,
  AdditionalText,
  Contributor,
  Creator,
  DateEntry,
  DepositionData,
  ExpectedError,
  FieldValue,
  Funding,
  Identifier,
  RdmRecordForm,
  RecordForm,
  RelatedIdentifier,
} from "./fixtures";
export { anonymous, authFile, switchUser, usersFor, adminUser } from "./fixtures/auth";
export type { AuthUser, TestUser, WorkerUsers } from "./fixtures/auth";
export * from "./fixtures/seed";
export { a11y, checkAccessibility } from "./fixtures/accessibility";
export * from "./fixtures/communityRoles";
export { Model, apiPath, currentModel, defaultModel } from "./fixtures/model";
export * from "./fixtures/recordsApi";
export type { RecordsApiData, RecordsApiDataRecord } from "./fixtures/api";

// default locators
export { locators, updateLocators } from "./locators";
export type {
  Locators,
  LocatorOverrides,
  GlobalLocators,
  HeaderLocators,
  HomePageLocators,
  SearchPageLocators,
  UploadPageLocators,
  PreviewPageLocators,
  NewCommunityPageLocators,
  CommunitiesPageLocators,
  CommunitySearchPageLocators,
  CommunityDetailPageLocators,
  MyDashboardPageLocators,
  RecordDetailPageLocators,
  LoginPageLocators,
  AdministrationPageLocators,
  FooterLocators,
} from "./locators";

// pages
export * from "./pages";

// tests
export * from "./tests/e2e";

export {
  authenticateUsers,
  checkFixtures,
  cleanupUsers,
  recordsApiTests,
} from "./tests/api";
