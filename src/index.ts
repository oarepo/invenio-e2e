// config
export { appConfig, AppConfig, skipTitles } from "./config";

// types
export * from "./types";

// test runner
export { test, registerPages } from "./fixtures";
export type {
  InvenioTest,
  Creator,
  DepositionData,
  ExpectedError,
  RecordForm,
} from "./fixtures";
export { anonymous, authFile, usersFor, adminUser, apiUser } from "./fixtures/auth";
export type { AuthUser, TestUser, WorkerUsers } from "./fixtures/auth";
export * from "./fixtures/seed";

// default locators
export { locators, Locators, updateLocators } from "./locators";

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
