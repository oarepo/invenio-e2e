import { appConfig } from "../config";
import type { PageClasses } from "../pages";
import type { DepositionData } from "./depositionData";

/**
 * A record model of the repository (InvenioRDM has one, `records`; oarepo repositories
 * may have several: `datasets`, …). The record suites run once per model (README
 * "Multiple models"); the `model` fixture is the model of the running test.
 */
export interface Model {
  /** Name, shown in the test titles (`datasets › Deposition Tests › …`). */
  name: string;
  /** Root of the model's records API, e.g. `/api/datasets`; relative to the base URL or absolute. */
  apiBaseUrl: string;
  /** Prefix of the model's UI routes, e.g. `/datasets` (`/datasets/uploads/new`); "" for InvenioRDM. */
  uiBaseUrl: string;
  /** Deposit form data of the model (default: the `depositionData` fixture's). */
  depositionData?: DepositionData;
  /** Page classes of the model, replacing the registered ones (e.g. its deposit page). */
  pages?: Partial<PageClasses>;
}

/** InvenioRDM's model; `RECORDS_API_PATH` still sets its API for single-model repositories. */
export const defaultModel: Model = {
  name: "records",
  apiBaseUrl: appConfig.recordsApiPath,
  uiBaseUrl: "",
};

/**
 * Path of a model's records API (its `apiBaseUrl` without the host), for matching requests.
 * @param model A model whose `apiBaseUrl` may be absolute.
 * @returns E.g. `/api/datasets`.
 */
export function apiPath(model: Model): string {
  return new URL(model.apiBaseUrl, appConfig.baseURL).pathname.replace(/\/$/, "");
}

let current: Model = defaultModel;

/**
 * The model of the running test, for the seed helpers (which take only an API context).
 * Set by the `model` fixture at the start of every test: a worker runs one test at a time.
 * @returns The `model` fixture's value; `defaultModel` outside tests.
 */
export function currentModel(): Model {
  return current;
}

/**
 * Sets the model of the running test (the `model` fixture does).
 * @param model The `model` fixture's value.
 */
export function setCurrentModel(model: Model): void {
  current = model;
}
