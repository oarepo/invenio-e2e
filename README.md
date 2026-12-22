# E2E Testing Framework for Invenio

**Note:** This is a suggestion only; it might be changed or abandoned at any time.

## Dependencies

- [Node.js](https://nodejs.org/en/) (v22 or higher)
- [pnpm](https://pnpm.io/) (v9.0.0 or higher)

## How to Try It Out

> [!NOTE]
> **Latest update:** tested against InvenioRDM 14 (`invenio-app-rdm` 14.0.7) and 15 (15.0.0b10.dev0), repositories created with `invenio-cli init rdm`.

### Directory Structure

At the beginning, you have just your repository:

```text
parent-directory
  +-- <my-repository>
        +-- site
```

You will need to change it to the following structure:

```text
parent-directory
  +-- <my-repository>
         +-- e2e
         +-- site
  +-- invenio-e2e
         +-- ...
  +-- pnpm-workspace.yaml
```

### Steps

1. Create a `pnpm-workspace.yaml` file in parent directory:

   ```yaml
   # pnpm-workspace.yaml
   packages:
     - <my-repository>/e2e
     - invenio-e2e
   ```

2. Clone the `invenio-e2e` repository from GitHub:

   ```bash
   gh repo clone oarepo/invenio-e2e
   # Switch to a feature branch if needed
   ```

3. Create the `e2e` directory inside your repository:

   ```bash
   cp -r invenio-e2e/e2e <my-repository>/e2e
   ```

   `e2e/env.sh` holds the repository-specific commands and settings: the install and
   setup commands the CI workflow runs, and variables such as `SSL_CERT`. The server
   script of step 8 and the CI workflow source it;
   change it if your repository is not set up with `invenio-cli`.

4. Install dependencies:

   ```bash
   cd <my-repository>/e2e
   pnpm install
   ```

5. Write the test data fixtures to your repository's `app_data` folder:

   ```bash
   cd <my-repository>/e2e
   pnpm exec invenio-e2e-prepare-fixtures          # options: --sets 8 --target ../app_data --force
   ```

   The script writes the users, communities and records the tests expect:

   | File               | Content                                                                                                                                                                                                                                                |
   | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
   | `users.yaml`       | `user@demo.org` (default user of `login()`), `admin@demo.org`, `login-test@demo.org`, and one **set of users per Playwright worker** (`user-w0@example.com`, `member-w0@…`, `reader-w0@…`, `curator-w0@…`, `manager-w0@…`, `owner-w0@…`, then `-w1` …) |
   | `communities.yaml` | communities `e2e-public`, `e2e-restricted`, `e2e-review` (copied from `fixtures/`)                                                                                                                                                                     |
   | `records.yaml`     | public metadata-only records with `E2E fixture record: …` titles: the landing-page record and three search records (copied from `fixtures/`)                                                                                                           |

   Each worker acts as its own users, so parallel tests never share a user's
   data (dashboard, requests) and can't hit InvenioRDM's per-user membership cache
   from two places at once. `--sets` (default 8) is therefore the **maximum number of
   workers**. With more workers, the setup fails and asks you to re-run the script.

   InvenioRDM loads these files when the repository is set up
   (`invenio-cli services setup`, which runs `invenio rdm-records fixtures`).
   If your instance is already set up, load only the users (the script prints the
   command). Re-running `invenio rdm-records fixtures` would create the records again.

   **Fixture records added later** (e.g. the search tests' records after an upgrade of
   this package): re-run the script, then load only the records whose title is missing,
   from the repository root (`checkFixtures` lists what is missing):

   ```bash
   .venv/bin/invenio shell <<'EOF'
   from pathlib import Path
   import yaml
   from invenio_access.permissions import system_identity
   from invenio_rdm_records.proxies import current_rdm_records_service as service
   for entry in yaml.safe_load(Path("app_data/records.yaml").read_text()):
       title = entry["metadata"]["title"]
       if not service.search(system_identity, params={"q": f'metadata.title:"{title}"'}).total:
           service.publish(system_identity, service.create(system_identity, entry).id)
   EOF
   ```

   Notes:

   - A file in `app_data` replaces the InvenioRDM default file with the same name.
     The script does not overwrite files it did not generate (unless `--force`). If
     your repository has its own `users.yaml`, `communities.yaml` or `records.yaml`,
     merge the entries.
   - Communities and records are created by background (Celery) tasks, so the worker
     must be running (step 8 starts it) before they appear.
   - The naming of the per-worker users is defined in `scripts/users.js`. The static
     users match the defaults in `src/config/env.ts`. If you change those, set the
     matching `INVENIO_*_EMAIL` / `INVENIO_*_PASSWORD` environment variables.

6. Load the fixtures with public test users. The invite-member and share tests
   search users by email, which finds only users with a public profile and email.
   InvenioRDM sets this when it creates a user, so set it for the setup:

   ```bash
   cd <my-repository>
   export INVENIO_ACCOUNTS_DEFAULT_USER_VISIBILITY=public
   export INVENIO_ACCOUNTS_DEFAULT_EMAIL_VISIBILITY=public
   invenio-cli services setup   # or, if already set up, the users-only command printed in step 5
   ```

   The other settings the tests need: step 8.

7. Generate the translations and install the browser:

   ```bash
   source .venv/bin/activate
   cd e2e
   pnpm run build-translations -l en -l de -l cs   # one call: each call replaces the file
   pnpm exec playwright install chromium
   ```

   Only `toHaveI18nText` uses the translations; the other tests run without them.

8. Run your server in another terminal:

   ```bash
   cd <my-repository>/e2e
   pnpm exec invenio-e2e-run-server
   ```

   This runs the web app on [Granian](https://github.com/emmett-framework/granian)
   (4 processes, HTTPS with the repository's `docker/nginx/test.crt`, or `SSL_CERT` /
   `SSL_KEY`), the Celery
   worker with beat and the invenio-jobs scheduler; it installs Granian into the repository's `.venv`
   on first use. Ctrl-C stops both. Settings: `HOST`, `PORT`, `WORKERS`, `THREADS`
   environment variables; `RELOAD=1` restarts the web app when `site/`, `templates/` or
   `invenio.cfg` change. The Docker services must be running
   (`invenio-cli services start`).

   It sets the test-only settings as environment variables (export another value to
   override): `INVENIO_RATELIMIT_ENABLED=False` (the tests run in parallel from one IP
   address and would hit the rate limits; never disable them on a production
   instance) and `INVENIO_RECORDS_RESOURCES_FILES_ALLOWED_DOMAINS='["inveniordm.docs.cern.ch"]'`
   (for the FETCH file transfer test).

   The features the tests need go to the repository's `invenio.cfg` (an exported
   `INVENIO_<NAME>` overrides them):

   ```python
   # e2e tests (invenio-e2e)
   COMMUNITIES_ALLOW_MEMBERSHIP_REQUESTS = True  # membership requests suite (off by default)
   COMMUNITIES_COLLECTIONS_ENABLED = True  # collections suite (off by default)
   ```

   Without them the suites named in the comments fail.

   It starts Mailpit for the emails, see "Emails" below (`MAILPIT=0` to skip it).

   Don't use `invenio-cli run` for the tests: its single-process Flask dev server
   sometimes never answers a request when tests navigate in parallel (about one full
   run in three had a test hang for 2 minutes), and it is the bottleneck for more
   Playwright workers. With Granian, the default 8 Playwright workers take ≈ 18 s
   (≈ 29 s with 4).

9. Run tests:

   ```bash
   cd <my-repository>/e2e
   pnpm exec playwright test
   ```

How a test run works:

- The `setup` project (`tests/auth.setup.ts`) logs in every test user once (via the
  REST API, for as many user sets as there are workers) and stores the sessions in
  `playwright/.auth/`. It also checks that the `app_data` fixture data is loaded
  (`checkFixtures()`; waits up to 30 s for Celery) and fails with instructions if not.
  The `teardown` project logs them out at the end.
- Every worker has its own users (`users` fixture: `users.reader.email`, `users.member.name`, …).
  UI tests start logged in as their worker's `user`. Suites that need another user use
  `test.use({ storageState: authFile("admin") })`, and tests switch users with the
  `loginAs("reader")` / `loginAs("anonymous")` fixture (cookie swap, no UI login).
- Read-only tests use the data loaded from `fixtures/*.yaml`. Tests that change data
  create their own through the REST API (`api` / `apiAs` fixtures and the helpers in
  `src/fixtures/seed.ts`, e.g. `createCommunity`, `createRecord`, `addMember`). API tests of records
  can use the checking steps in `src/fixtures/recordsApi.ts` (`createDraft`, `uploadFileLocal`,
  `uploadFileFetch`, `uploadFileMultipart`, `publishAndVerify`); all are exported by the package.
- Tests run in parallel (`fullyParallel: true`, 8 workers locally and 2 on CI; change with `--workers`, at most the number of user sets).
- Two phases: the `chromium` and `API` projects run first; then the `chromium-phase2`
  project runs `tests/phase2.spec.ts` (`phase2Tests`) with one worker. These tests check
  lists of the newest items, which data created by parallel tests would push out.
  Phase 2 is skipped if a test of phase 1 fails. A `--grep` still runs all the
  dependencies. To run phase 2 alone, use `--project=setup --no-deps`, then
  `--project=chromium-phase2 --no-deps`.

### Choosing the tests

Which tests run is configured in one place, the repository's `e2e/playwright.config.ts`,
so local runs and CI use the same plain `pnpm exec playwright test`:

```ts
import { appConfig, skipTitles } from "@inveniosoftware/invenio-e2e";

export default defineConfig({
  // E2E_READ_ONLY=1: only the tests that change no data (e.g. against production)
  grep: /^(1|true)$/i.test(process.env.E2E_READ_ONLY ?? "") ? /@readonly/ : undefined,
  // tests of the invenio-e2e suites that don't apply to this repository
  grepInvert: skipTitles("Delete community", "Communities – Settings"),
  ...
```

- `skipTitles(...)` skips the tests whose full title contains one of the texts; a
  `describe` title skips its whole group. The texts are matched literally.
- Tags (`test("…", { tag: "@readonly" }, …)`):
  - `@readonly`: the test changes no data — it only reads, logs in or out. The setup
    and teardown tests have it too, so they run in read-only mode. A read-only instance
    still needs the e2e users (README step 5) and the `app_data` fixture data.
    Tag a new test only if it creates nothing: untagged tests are left out in
    read-only mode, which is the safe default.
  - `@api`: the REST API tests.
- For a one-off run: `pnpm exec playwright test --grep @readonly`, `--grep-invert "Delete community"`.

A repository that differs from InvenioRDM can also adapt the tests' data:

- `e2e/models.ts`: the record models, see "Multiple models" below. A repository with
  one model that only differs in its API path may instead export `RECORDS_API_PATH`
  (default `/api/records`) in `env.sh`.
- `seedSteps`: the publish and community-submission steps of the seed helpers. A
  repository that publishes through requests replaces them in its e2e fixtures:
  `Object.assign(seedSteps, { publish: async (api, draftId) => { … } })`.
  `seedSteps.prepareCommunity(admin, community)` prepares a community created through
  the UI (a new subcommunity) before records are added to it: nothing in InvenioRDM;
  oarepo sets the community's allowed and default workflow there.
- `a11y.knownIssues`: the axe rules (by id, with the reason) that the accessibility
  suite (`accessibilityTests`, WCAG 2.1 A and AA on the main pages) accepts because the
  repository must accept for now (none by default: all are to be fixed). Every violation,
  known or not, is printed as a warning (`[a11y] <url>: <rule> …`, marked
  `[known issue]`) and added to the test's annotations ("warning", HTML report), and
  axe's full report is attached ("axe"). A repository adds its own:
  `Object.assign(a11y.knownIssues, { "rule-id": "why" })`; `checkAccessibility(page,
  testInfo)` checks any other page.
- `communityRoles`: the community role ids by purpose (`owner`, `curator` who accepts
  requests, `submitter` who may submit, `reader`) and `all` roles for the Roles suite
  (with `canEdit`: whether the role sees the Edit button of a community record, and
  `canReadRestricted`: whether it may read the community's restricted records). A
  repository with other roles replaces them in its e2e fixtures:
  `Object.assign(communityRoles, { submitter: "submitter", all: [{ id: "reader", canEdit: false, canReadRestricted: false }, …] })`.
  The Roles suite logs in as the worker's account named after each role
  (`scripts/users.js`), so every role in `all` needs such an account.
- `recordLandingExtrasTests(test, { exportFormats: ["json", "dcat"] })`: the export
  formats of the Export test.

### Emails

Tests that follow an email (a guest's access request: confirm the address, then the
secret link) read it from [Mailpit](https://mailpit.axllent.org), through the `mailbox`
fixture (`await mailbox.waitForLink(to, /pattern/)`). `invenio-e2e-run-server` starts it
from the library's `docker/mailpit.yml` (its own compose project `invenio-e2e`, so the
repository's `docker-compose.yml` stays as it is: SMTP on port 1025, web UI and API on
http://127.0.0.1:8025) and points the server at it:
`INVENIO_MAIL_SERVER=127.0.0.1`, `INVENIO_MAIL_PORT=1025`, `INVENIO_MAIL_SUPPRESS_SEND=False`
(export others to override). `MAILPIT=0` skips it; the tests then stop before the email
(with an annotation). `MAILPIT_URL` points the tests at another Mailpit. Stop it with
`docker compose -f node_modules/@inveniosoftware/invenio-e2e/docker/mailpit.yml down`.

### Multiple models

A repository may have several record models (oarepo: `datasets`, `mp`, …), each with
its own records API (`/api/datasets`) and UI routes (`/datasets/uploads/new`,
`/datasets/records/<id>`). The record suites (deposition, landing page, CRUD, access,
the records API) run once per model; the others run once, with the first model.

List the models in `e2e/models.ts`, with all their fields:

```ts
import type { Model } from "@inveniosoftware/invenio-e2e";

export const models: Model[] = [
  { name: "datasets", apiBaseUrl: "/api/datasets", uiBaseUrl: "/datasets" },
  {
    name: "mp",
    apiBaseUrl: "/api/mp",
    uiBaseUrl: "/mp",
    depositionData: mpDepositionData,
    pages: { depositPage: MpDepositPage },
  },
];
```

- `apiBaseUrl` is the root of the model's records API, `uiBaseUrl` the prefix of its UI
  routes; InvenioRDM's model (`defaultModel`) has `/api/records` and `""`. They may be
  absolute (a model on another host then needs its own login: the stored sessions are
  per host). To change them for one run, read them from the environment in
  `models.ts` (`process.env.MP_API_BASE_URL ?? "/api/mp"`).
- `depositionData` and `pages` replace the `depositionData` fixture and registered page
  classes for that model's tests.
- The spec files loop over the models (template `e2e/tests/invenio.spec.ts`):
  `for (const model of models) test.describe(model.name, () => { test.use({ model }); depositionTests(test); … })`.
  The test titles start with the model (`datasets › Deposition Tests › …`): run one with
  `--grep datasets` (it also matches test titles that contain the name); CI can split
  the run with `--shard`.
- In tests, the `model` fixture is the test's model; pages have it as `this.model`
  (build URLs as `` `${this.model.uiBaseUrl}/uploads/new` ``), the seed helpers use
  `currentModel()`, and `apiPath(model)` gives the API path for matching requests.
- The app_data fixture records exist in one model only: `checkFixtures(models[0])`
  checks them there; the landing-page tests that read them fail for the other models
  until they have fixture records too.

## What is tested

### API

### UI

### Translations

## Locators, pages and tests

The code is split into three layers. Each kind of change has one place:

| What                                              | Where                                                                                         | Example                                                       |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Selector strings                                  | `src/locators/defaultLocators.ts`; a repository overrides them in its `e2e/locators/index.ts` | `embargoedLabel: "span.ui.label.access-status.embargoed"`     |
| `Locator` getters and actions (click, fill, open) | Page classes in `src/pages/`                                                                  | `get embargoedLabel(): Locator`, `clickEdit()`                |
| Assertions                                        | Tests in `src/tests/`                                                                         | `await expect(recordDetailPage.embargoedLabel).toBeVisible()` |

Rules:

- **Never put a selector string in a page or test.** Add it to the locators, so repositories with a different UI can override it.
- **No UI text in locators.** Labels, headings, `aria-label`s and titles are translated, so a locator that matches them fails in other languages. Use ids, `name` / `value` / `href` attributes, `data-testid`s, or (as a last resort) component classes and icons. Text from test data (titles, names, emails) is fine. Options that carry only their label are found by their key and position (see `selectSortOption`, `selectCitationStyle`). Elements without a stable attribute should get upstream `data-testid`s; their locators switch once those are released.
- Page methods and test values use ids and keys, not labels: `selectResourceType("dataset")`, `toggleFilterCheckbox("embargoed")`, `inviteMember(email, "reader")`, `setSharePermission("edit")`.
- **Pages return locators; tests assert.** A page exposes an element as a getter (or a method if it takes a parameter), built with `this.visible(this.locators.…)`. `visible()` returns the first visible match, so it is safe with `toBeVisible()` even if the selector matches several elements.
- **Don't add `isXxx()` / `hasXxx()` methods that return `true`/`false`** for tests to check. Use Playwright's assertions (`toBeVisible`, `toHaveCount(0)`, `toHaveText`, `toContainText`, `toBeVisible({ visible: flag })`): they wait by themselves and a failure names the selector and shows what was found. A boolean method is fine only when code branches on it (e.g. `isUserLoggedIn`, used by `logout()`).
- To retry after reloading (e.g. until the search index caught up), wrap the steps in `await expect(async () => { …; await expect(…).toBeVisible({ timeout: 2_000 }); }).toPass()`.

Adding a check for a new element in this package:

```ts
// src/locators/defaultLocators.ts, in recordDetailPage
doiBadge: "#record-doi-badge",

// src/pages/recordDetailPage.ts
/** The DOI badge in the record sidebar. */
get doiBadge(): Locator {
  return this.visible(this.locators.recordDetailPage.doiBadge);
}

// a test
await expect(recordDetailPage.doiBadge).toContainText("10.");
```

In this package, a new locator in an existing section needs nothing else. A new **section** in `defaultLocators.ts` also needs its interface in `src/locators/index.ts` (`XxxLocators` and its entry in `Locators`), and its export in `src/index.ts`.

### Locators in a repository

Your locators live in `e2e/locators/index.ts` and are deep-merged over the defaults by `updateLocators(locators)` in `e2e/fixtures/index.ts`.

**Changing a selector** is enough to make the bundled tests work with your UI:

```ts
// e2e/locators/index.ts
import type { LocatorOverrides } from "@inveniosoftware/invenio-e2e";

export const locators: LocatorOverrides = {
  recordDetailPage: { doiBadge: ".my-theme .doi" },
};
```

`LocatorOverrides` checks the names and types: a misspelled section or locator, or a string where the default is a function, is a compile error.

**Adding locators** (for your own pages and tests): give them a value in `locators` as above, and declare their types in the same file. TypeScript then knows them everywhere — in the `locators` fixture, in your page subclasses and in the bundled pages:

```ts
// e2e/locators/index.ts
import type { LocatorOverrides } from "@inveniosoftware/invenio-e2e";

declare module "@inveniosoftware/invenio-e2e" {
  // add to an existing section: use the section's interface
  interface UploadPageLocators {
    tab: (name: string) => string;
  }
  // add a new section: use `Locators`
  interface Locators {
    myPage: { banner: string };
  }
}

export const locators: LocatorOverrides = {
  uploadPage: { tab: (name) => `.form-tabs [data-tab="${name}"]` },
  myPage: { banner: "#my-banner" },
};
```

```ts
// a page subclass: no type parameters needed
class MyDepositPage extends DepositPage {
  async openTab(name: string): Promise<void> {
    await this.page.locator(this.locators.uploadPage.tab(name)).click();
  }
}

// a test
await expect(page.locator(locators.myPage.banner)).toBeVisible();
```

Each section has its own interface, named after it: `global` → `GlobalLocators`, `header` → `HeaderLocators`, `uploadPage` → `UploadPageLocators` (used by `DepositPage`), …, `footer` → `FooterLocators`. Add to a section through its interface, not by repeating the section in `interface Locators { uploadPage: {…} }` — that is a compile error ("Subsequent property declarations must have the same type").

Pitfalls:

- The module name in `declare module` must be exactly the package name you import from (`"@inveniosoftware/invenio-e2e"`), and the file must be included by your `tsconfig.json`. Otherwise the declaration is silently ignored and the new locators are "unknown properties".
- The declaration is a promise to the compiler only: a declared locator without a value in `locators` compiles, and fails at run time (`locator(undefined)`). Keep the declaration and the value side by side in this file.

### Pages

Adding a page:

- **In this package:** write the class in `src/pages/`, export it from `src/pages/index.ts`, and add it to `AllPages` and `defaultPages` in the same file (the compiler checks that the class in `defaultPages` matches the `AllPages` entry). The page fixtures are generated from `defaultPages`.
- **In a repository:** register your page (or a subclass replacing a default one) in `e2e/fixtures/index.ts` — one `registerPages` call with all of them — and declare new names in `AllPages`:

  ```ts
  export const test = invenio_test.extend({
    locators: updateLocators(locators),
    ...registerPages({ myPage: MyPage }),
  });

  declare module "@inveniosoftware/invenio-e2e" {
    interface AllPages {
      myPage: MyPage;
    }
  }
  ```

Pages are created when first used, by the `availablePages` registry of the test: a test asks for the fixture (`async ({ myPage }) => …`), and a page that navigates elsewhere returns `this.availablePages.otherPage`. Both get the same instance, and a test doesn't need to request the pages it navigates to.

The browser locale is Playwright's `locale` option: `test.use({ locale: "cs" })` sets the `Accept-Language` header and `navigator.language`, and the i18n service starts with that language.

To check that the tests don't depend on the UI language, run the whole suite in another language: enable it on the server and set `E2E_LOCALE` (read by the template's `playwright.config.ts`):

```bash
INVENIO_I18N_LANGUAGES='[("cs", "Czech")]' pnpm exec invenio-e2e-run-server   # or your usual start, with the variable set
E2E_LOCALE=cs pnpm exec playwright test
```

## Development

This package contains linter configuration and scripts to build and test the code.
Please run:

```bash
pnpm install

pnpm run lint
pnpm run lint:fix

pnpm run prettier
pnpm run prettier:fix
```
