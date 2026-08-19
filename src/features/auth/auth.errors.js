const messages = {
  EMAIL_TAKEN: "An account with this email already exists.",
  INVALID_CREDENTIALS: "Email or password is incorrect.",
  RATE_LIMITED: "Too many attempts. Please wait a moment and try again.",
  VALIDATION_ERROR: "Check the highlighted fields and try again.",
};

export function authErrorMessage(error) {
  if (error?.code && messages[error.code]) return messages[error.code];
  if (error?.status === 0) return "Unable to reach the server. Check your connection and try again.";
  return "Authentication could not be completed. Please try again.";
}
