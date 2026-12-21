import { recordsApiTests, test } from "@inveniosoftware/invenio-e2e";

import { models } from "../../models";

// the records API tests, once per model
for (const model of models) {
  test.describe(model.name, () => {
    test.use({ model });
    recordsApiTests(test);
  });
}

/*
 * To skip some tests of a suite, list their titles in `grepInvert: skipTitles(...)`
 * of playwright.config.ts (README "Choosing the tests").
 */
