import path from "path";

import * as dotenv from "dotenv";

const ENV = process.env.ENV || "dev";
dotenv.config({ path: path.resolve(__dirname, `../.env.${ENV}`) });

/**
 * Application configuration assembled from environment variables.
 *
 * Defaults to local development values when relevant environment variables
 * are not provided.
 * @property baseURL - Base URL of the tested application.
 * @property e2eRootPath - Root path for end-to-end tests.
 * @property userEmail - Login email for authentication in the tested application.
 * @property userPassword - Login password for authentication in the tested application.
 * @property authUserFilePath - Path (relative to project root) to the file where the authenticated user state is stored.
 * @property logXhrRequests - Enable logging of XHR and fetch requests/responses. Set LOG_XHR=true to enable.
 * @property adminEmail - Login email for admin authentication in the tested application (for tests that require admin privileges).
 * @property adminPassword - Login password for admin authentication in the tested application (for tests that require admin privileges).
 * @property authAdminFilePath - Path (relative to project root) to the file where the authenticated admin state is stored.
 * @property dataFolderPath - Path (relative to project root) to the folder where test data files are stored.
 * @property s3DefaultBlockSize - Default block size in bytes for multipart uploads to S3-compatible storage.
 */
export const appConfig = {
  baseURL: process.env.BASE_URL || "https://127.0.0.1:5000",
  e2eRootPath: process.env.E2E_ROOT_PATH || process.cwd(),
  // User login for tested app
  userEmail: process.env.INVENIO_USER_EMAIL || "user@demo.org",
  userPassword: process.env.INVENIO_USER_PASSWORD || "123456",
  authUserFilePath: process.env.AUTH_USER_FILE_PATH || "playwright/.auth/user.json",
  // Admin login for tested app (for tests that require admin privileges)
  adminEmail: process.env.INVENIO_ADMIN_EMAIL || "admin@demo.org",
  adminPassword: process.env.INVENIO_ADMIN_PASSWORD || "123456",
  authAdminFilePath: process.env.AUTH_ADMIN_FILE_PATH || "playwright/.auth/admin.json",
  dataFolderPath: process.env.DATA_FOLDER_PATH || "data",
  logXhrRequests: process.env.LOG_XHR === "true",
  // S3_DEFAULT_BLOCK_SIZE=5MB by default; change in invenio.cfg
  s3DefaultBlockSize: process.env.S3_DEFAULT_BLOCK_SIZE
    ? parseInt(process.env.S3_DEFAULT_BLOCK_SIZE)
    : 5 * 1024 * 1024,
};

console.log("[ENV] Loaded from .env:", {
  env: ENV,
  baseURL: appConfig.baseURL,
  e2eRootPath: appConfig.e2eRootPath,
});

export type AppConfig = typeof appConfig;

/**
 * Absolute path of a file in the test data folder (`appConfig.dataFolderPath`).
 * @param parts Path segments below the data folder, e.g. `("UploadFiles", "Anon.jpg")`.
 * @returns The absolute path.
 */
export function dataFilePath(...parts: string[]): string {
  return path.resolve(__dirname, "..", appConfig.dataFolderPath, ...parts);
}
