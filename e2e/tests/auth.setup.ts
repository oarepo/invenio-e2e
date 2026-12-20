import { authenticateUsers } from '@inveniosoftware/invenio-e2e';

// Log in every test user once and store its session in playwright/.auth/*.json.
// UI and API tests reuse these sessions instead of logging in again.
authenticateUsers();
