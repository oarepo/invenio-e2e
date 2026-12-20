# E2E Testing Framework for Invenio

**Note:** This is a suggestion only; it might be changed or abandoned at any time.

## Dependencies

- [Node.js](https://nodejs.org/en/) (v20.11.0 or higher)
- [pnpm](https://pnpm.io/) (v9.0.0 or higher)

## How to Try It Out

> [!NOTE]
> **Latest update:** tested against [invenio-dev-latest master branch](https://github.com/Samk13/invenio-dev-latest) at commit [#005a90c1346ce8acad78277f7811d09940ce9b29](https://github.com/Samk13/invenio-dev-latest/commit/005a90c1346ce8acad78277f7811d09940ce9b29)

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

4. Install dependencies:

    ```bash
    cd <my-repository>/e2e
    pnpm install
    ```

5. Copy the test data fixtures to your repository's `app_data` folder:

    ```bash
    cp invenio-e2e/fixtures/*.yaml <my-repository>/app_data/
    ```

    The `fixtures` folder contains the users (default user, admin and the community
    role users), communities and records the tests expect:

    | File | Content |
    |---|---|
    | `users.yaml` | `user@demo.org`, `admin@demo.org`, `reader/curator/manager/owner@example.com`, `login-test@demo.org` |
    | `communities.yaml` | communities `e2e-public`, `e2e-restricted`, `e2e-review` |
    | `records.yaml` | public, metadata-only records with `E2E fixture record: …` titles |

    InvenioRDM loads these files when the repository is set up
    (`invenio-cli services setup`, which runs `invenio rdm-records fixtures`).
    If your instance is already set up, load them with:

    ```bash
    cd <my-repository>
    source .venv/bin/activate
    invenio rdm-records fixtures
    ```

    Notes:

    * A file in `app_data` replaces the InvenioRDM default file with the same name.
      If your repository already has a `users.yaml`, `communities.yaml` or
      `records.yaml`, merge the entries instead of overwriting the file.
    * Existing users and communities are skipped, but **records are created again on
      every run** of `invenio rdm-records fixtures`, so run it only once.
    * Communities and records are created by background (Celery) tasks, so the worker
      must be running (`invenio-cli run` starts it) before they appear.
    * The credentials in `users.yaml` match the defaults in `src/config/env.ts` and
      `src/fixtures/roleUsers.ts`. If you change them, set the matching
      `INVENIO_*_EMAIL` / `INVENIO_*_PASSWORD` environment variables.


6. Add this to your `invenio.cfg` to enable tests for the FETCH transport:

```python
# invenio.cfg

RECORDS_RESOURCES_FILES_ALLOWED_DOMAINS = [
    "inveniordm.docs.cern.ch",
]
```

7. Initialize translations

```bash

source .venv/bin/activate
cd e2e
npm run build-translations -- -l en
npm run build-translations -- -l de
npm run build-translations -- -l cs
```

7. Run your server in another terminal:

    ```bash
    cd <my-repository>
    invenio-cli run
    ```

8. Run tests:

    ```bash
    cd <my-repository>/e2e
    npx playwright test
    ```

Tests can be filtered with the following tags:

* `@api` - run API tests
* `@smoke` - run smoke tests

Example:

```bash
    npx playwright test --grep "@api|@smoke"
```

## What is tested

### API

### UI

### Translations

## Development

This package contains linter configuration and scripts to build and test the code.
Please run:

```bash
pnpm install

npm run lint
npm run lint:fix

npm run prettier
npm run prettier:fix
```
