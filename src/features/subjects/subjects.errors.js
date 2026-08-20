import { ApiError } from "../../services/api/client.js";

export function fieldsFromApiError(error) {
  if (!Array.isArray(error?.details)) return {};
  return Object.fromEntries(
    error.details
      .filter((detail) => typeof detail.field === "string")
      .map((detail) => [detail.field, detail.message]),
  );
}

export function domainErrorMessage(error, fallback = "The request could not be completed. Please try again.") {
  if (error instanceof ApiError) {
    if (["SUBJECT_NAME_TAKEN", "SUBJECT_HAS_TASKS", "INVALID_TASK_ORDER", "INVALID_TASK_TRANSITION"].includes(error.code)) {
      return error.message;
    }
    if (error.status === 401) return "Your session has ended. Log in again to continue.";
  }
  return fallback;
}
