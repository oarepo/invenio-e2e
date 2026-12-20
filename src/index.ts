// config
export { testConfig, appConfig, TestConfig, AppConfig } from "./config";

// types
export * from "./types";

// test runner
export { test, registerPage } from "./fixtures";
export type { InvenioTest } from "./fixtures";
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
  authenticateUserForApiTesting,
  apiTestingCleanup,
  authenticateUsers,
  cleanupUsers,
  recordsApiTests,
} from "./tests/api";
