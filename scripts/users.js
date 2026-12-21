/**
 * Naming of the per-worker e2e test users.
 *
 * Shared by `prepare-fixtures.js` (writes them to app_data/users.yaml) and
 * `src/fixtures/auth.ts` (logs them in and hands them to the tests), so the two
 * can not drift apart.
 *
 * Every Playwright worker gets its own set of users (by `testInfo.parallelIndex`):
 * parallel requests of one user race in InvenioRDM's community-membership cache,
 * and private data (dashboard, requests) of a user stays private to one worker.
 */

/**
 * Users in one set: the default (logged-in) user, the community role users, the
 * submitter and the depositor.
 * - The submitter is a member (`communityRoles.submitter`) of the shared review fixture
 *   community, as a repository may let only members submit to a community; kept apart
 *   so that no other user's memberships depend on that fixture.
 * - The depositor never creates or joins a community: the tests that start a new upload
 *   log in as it, so a repository that preselects a community for some users (e.g.
 *   members of exactly one) always shows them the same form.
 */
const ROLES = [
  "user",
  "member",
  "reader",
  "curator",
  "manager",
  "owner",
  "submitter",
  "depositor",
];

/** Number of user sets written by prepare-fixtures = max. number of workers. */
const DEFAULT_USER_SETS = 8;

/**
 * Credentials and full name of one user of a set.
 * The "-w<index>" suffixes keep emails and names unique as substrings too
 * ("E2E W1 Reader" is not part of "E2E W11 Reader"), as the UI is searched by text.
 * @param role One of ROLES.
 * @param index Index of the set (Playwright's parallelIndex).
 * @returns Email, password and full name of the user.
 */
function workerUser(role, index) {
  const Role = role[0].toUpperCase() + role.slice(1);
  return {
    email: `${role}-w${index}@example.com`,
    password: `${role}-w${index}-password`,
    name: `E2E W${index} ${Role}`,
  };
}

module.exports = { ROLES, DEFAULT_USER_SETS, workerUser };
