import { test, recordsApiTests } from "@inveniosoftware/invenio-e2e";

// Run all API tests by calling the function with the test instance and other parameters

recordsApiTests(test);

/*
 * To skip some tests of a suite, list their titles in `grepInvert: skipTitles(...)`
 * of playwright.config.ts (README "Choosing the tests").
 */
