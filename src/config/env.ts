import { existsSync } from "fs";
import path from "path";

import * as dotenv from "dotenv";

const ENV = process.env.ENV || "dev";
// `.env.dev` (or `.env.${ENV}`) of the e2e project the tests are run from
dotenv.config({ path: path.resolve(process.cwd(), `.env.${ENV}`) });

/**
 * Application configuration assembled from environment variables.
 *
 * Defaults to local development values when relevant environment variables
 * are not provided.
 * @property baseURL - Base URL of the tested application.
 * @property e2eRootPath - Root path for end-to-end tests.
 * @property userEmail - Login email for authentication in the tested application.
 * @property userPassword - Login password for authentication in the tested application.
 * @property adminEmail - Login email for admin authentication in the tested application (for tests that require admin privileges).
 * @property adminPassword - Login password for admin authentication in the tested application (for tests that require admin privileges).
 * @property authAdminFilePath - Path (relative to e2eRootPath) to the file where the authenticated admin state is stored.
 * @property dataFolderPath - Path (relative to e2eRootPath) to the folder with the e2e project's own test data files; see `dataFilePath`.
 * @property recordsApiPath - Records REST API endpoint of the default model (`defaultModel`); a repository with other or several models lists them in `e2e/models.ts` instead.
 * @property s3DefaultBlockSize - Default block size in bytes for multipart uploads to S3-compatible storage.
 * @property mailpitURL - Mailpit's API (docker/mailpit.yml), where the tests read the server's emails.
 */
export const appConfig = {
  baseURL: process.env.BASE_URL || "https://127.0.0.1:5000",
  e2eRootPath: process.env.E2E_ROOT_PATH || process.cwd(),
  // User login for tested app
  userEmail: process.env.INVENIO_USER_EMAIL || "user@demo.org",
  userPassword: process.env.INVENIO_USER_PASSWORD || "123456",
  // Admin login for tested app (for tests that require admin privileges)
  adminEmail: process.env.INVENIO_ADMIN_EMAIL || "admin@demo.org",
  adminPassword: process.env.INVENIO_ADMIN_PASSWORD || "123456",
  authAdminFilePath: process.env.AUTH_ADMIN_FILE_PATH || "playwright/.auth/admin.json",
  dataFolderPath: process.env.DATA_FOLDER_PATH || "data",
  recordsApiPath: process.env.RECORDS_API_PATH || "/api/records",
  // S3_DEFAULT_BLOCK_SIZE=5MB by default; change in invenio.cfg
  s3DefaultBlockSize: process.env.S3_DEFAULT_BLOCK_SIZE
    ? parseInt(process.env.S3_DEFAULT_BLOCK_SIZE)
    : 5 * 1024 * 1024,
  mailpitURL: process.env.MAILPIT_URL || "http://127.0.0.1:8025",
};

console.log("[ENV] Loaded from .env:", {
  env: ENV,
  baseURL: appConfig.baseURL,
  e2eRootPath: appConfig.e2eRootPath,
});

export type AppConfig = typeof appConfig;

/**
 * Absolute path of a test data file: from the e2e project's data folder
 * (`<e2eRootPath>/<dataFolderPath>`) if it is there, otherwise the library's own
 * (`src/data`). A project can add files or replace the library's ones.
 * @param parts Path segments below the data folder, e.g. `("UploadFiles", "Anon.jpg")`.
 * @returns The absolute path.
 */
export function dataFilePath(...parts: string[]): string {
  const own = path.resolve(appConfig.e2eRootPath, appConfig.dataFolderPath, ...parts);
  return existsSync(own) ? own : path.resolve(__dirname, "../data", ...parts);
}

/**
 * `grepInvert` for `playwright.config.ts`: skips the tests whose full title
 * (file, describe and test title) contains one of the texts.
 * @param titles Titles, e.g. `"Delete community"`; a describe title skips its whole group.
 * @returns The pattern, or `undefined` when no titles are given.
 */
export function skipTitles(...titles: string[]): RegExp | undefined {
  if (titles.length === 0) return undefined;
  return new RegExp(
    titles.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")
  );
}
