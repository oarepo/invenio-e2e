import path from "path";

import { ROLES, WorkerRole, workerUser } from "../../scripts/users";
import { appConfig } from "../config";

/** A test user; `name` is the full name shown in the UI (member lists, invitations). */
export interface TestUser {
  email: string;
  password: string;
  name: string;
}

/**
 * The admin user. Shared by all workers: the admin tests create no memberships,
 * so they can not hit the membership-cache race the per-worker users avoid.
 */
export const adminUser: TestUser = {
  email: appConfig.adminEmail,
  password: appConfig.adminPassword,
  name: process.env.INVENIO_ADMIN_NAME ?? "E2E Admin",
};

/** Default user of the API tests (`appConfig.authUserFilePath`). UI tests don't use it. */
export const apiUser: TestUser = {
  email: appConfig.userEmail,
  password: appConfig.userPassword,
  name: process.env.INVENIO_USER_NAME ?? "E2E User",
};

/** Users a UI test can act as: its worker's own set (scripts/users.js) and the admin. */
export type AuthUser = WorkerRole | "admin";
export type WorkerUsers = Record<AuthUser, TestUser>;

/**
 * The users of one Playwright worker (see scripts/users.js for why per worker).
 * @param index Playwright's `testInfo.parallelIndex`.
 * @returns The worker's users, by role, plus the admin.
 */
export function usersFor(index: number): WorkerUsers {
  const users = Object.fromEntries(
    ROLES.map((role) => [role, workerUser(role, index)])
  );
  return { ...users, admin: adminUser } as WorkerUsers;
}

/** Storage state of a user that is not logged in. */
export const anonymous = { cookies: [], origins: [] };

/**
 * Path to the stored session (Playwright storage state) of a user.
 * @param user Role of the user, or "admin".
 * @param index Playwright's `testInfo.parallelIndex`; not needed for "admin".
 * @returns Absolute path to the storage state file.
 */
export function authFile(user: AuthUser, index?: number): string {
  if (user !== "admin" && index === undefined) {
    throw new Error(
      `authFile("${user}") needs the worker index (testInfo.parallelIndex)`
    );
  }
  const file =
    user === "admin"
      ? appConfig.authAdminFilePath
      : `playwright/.auth/${user}-w${index}.json`;
  return path.resolve(appConfig.e2eRootPath, file);
}
