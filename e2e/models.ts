import { defaultModel } from "@inveniosoftware/invenio-e2e";

/*
 * The record models of the repository: the record suites run once per model, the first
 * one is the default for the other suites and holds the app_data fixture records.
 * InvenioRDM has one model; a repository with more lists them (README "Multiple models"):
 *   export const models: Model[] = [
 *     { name: "datasets", apiBaseUrl: "/api/datasets", uiBaseUrl: "/datasets" },
 *     { name: "mp", apiBaseUrl: "/api/mp", uiBaseUrl: "/mp" },
 *   ];
 */
export const models = [defaultModel];
