export type WorkerRole =
  | "user"
  | "member"
  | "reader"
  | "curator"
  | "manager"
  | "owner"
  | "submitter"
  | "depositor";

export const ROLES: WorkerRole[];
export const DEFAULT_USER_SETS: number;
export function workerUser(
  role: WorkerRole,
  index: number
): { email: string; password: string; name: string };
