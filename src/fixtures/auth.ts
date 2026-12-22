import { readFile } from "fs/promises";
import path from "path";

import type { BrowserContext } from "@playwright/test";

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

/**
 * Replaces the browser context's session cookies with a test user's stored ones (or
 * none for "anonymous"). A UI logout would kill the stored session that other tests and
 * workers share, so switching users swaps cookies instead. The open pages are left
 * (to about:blank) first: a response still in flight, e.g. of a page's polling, would
 * set the previous user's session cookie again. Navigate after switching.
 * @param context Browser context to switch.
 * @param user Test user, or "anonymous".
 * @param index Worker index (`testInfo.parallelIndex`).
 */
export async function switchUser(
  context: BrowserContext,
  user: AuthUser | "anonymous",
  index: number
): Promise<void> {
  await Promise.all(context.pages().map((page) => page.goto("about:blank")));
  await context.clearCookies();
  if (user === "anonymous") return;
  const state = JSON.parse(await readFile(authFile(user, index), "utf-8")) as {
    cookies: Parameters<BrowserContext["addCookies"]>[0];
  };
  await context.addCookies(state.cookies);
}
