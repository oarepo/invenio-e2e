import { phase2Tests } from "@inveniosoftware/invenio-e2e";

// use the local fixture so that overrides in ../fixtures and ../locators apply
import { test } from "../fixtures";
import { models } from "../models";

// phase 2: the `chromium-phase2` project runs this file with one worker, after the
// `chromium` and `API` projects (see playwright.config.ts)
test.use({ model: models[0] });

phase2Tests(test);
