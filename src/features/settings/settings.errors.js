import { ApiError } from "../../services/api/client.js";

export function settingsErrorMessage(error) {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Your session has ended. Log in again to manage settings.";
    if (error.status === 400) return "Some settings are invalid. Review the highlighted fields.";
    if (error.status >= 500) return "Settings could not be saved right now. Please try again.";
  }

  return "Settings could not be saved right now. Please try again.";
}
