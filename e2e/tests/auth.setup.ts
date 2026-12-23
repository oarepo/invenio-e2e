import { authenticateUsers, checkFixtures } from '@inveniosoftware/invenio-e2e';

import { models } from '../models';

// Log in every test user once and store its session in playwright/.auth/*.json.
// UI and API tests reuse these sessions instead of logging in again.
authenticateUsers();

// Fail early if the read-only test data (app_data fixtures) is not loaded.
checkFixtures(models[0]);
