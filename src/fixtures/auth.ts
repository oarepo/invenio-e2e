import path from "path";

import { appConfig } from "../config";
import { RoleUser, defaultRoleUsers } from "./roleUsers";

/**
 * Users that are logged in once by the setup project (see `authenticateUsers`)
 * and whose sessions are reused by all tests. Credentials must match the
 * users in `fixtures/users.yaml` (or the environment variables).
 */
export const authUsers = {
  user: { email: appConfig.userEmail, password: appConfig.userPassword },
  admin: { email: appConfig.adminEmail, password: appConfig.adminPassword },
  ...defaultRoleUsers,
  // used only by the community members tests (they change this user's requests)
  member: {
    email: process.env.INVENIO_MEMBER_EMAIL ?? "member@example.com",
    password: process.env.INVENIO_MEMBER_PASSWORD ?? "member-password",
    // community member lists show the full name (fixtures/users.yaml), not the email
    name: process.env.INVENIO_MEMBER_NAME ?? "E2E Member",
  },
} satisfies Record<string, RoleUser>;

export type AuthUser = keyof typeof authUsers;

/** Storage state of a user that is not logged in. */
export const anonymous = { cookies: [], origins: [] };

/**
 * Path to the stored session (Playwright storage state) of a user.
 * @param user Key of the user in `authUsers`.
 * @returns Absolute path to the storage state file.
 */
export function authFile(user: AuthUser): string {
  const file =
    user === "user"
      ? appConfig.authUserFilePath
      : user === "admin"
        ? appConfig.authAdminFilePath
        : `playwright/.auth/${user}.json`;
  return path.resolve(appConfig.e2eRootPath, file);
}
