import { cleanupUsers } from '@inveniosoftware/invenio-e2e';

// Log every test user out and delete the stored sessions.
cleanupUsers();
