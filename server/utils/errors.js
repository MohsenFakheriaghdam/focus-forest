export class AppError extends Error {
  constructor(message, { code = "INTERNAL_ERROR", details, statusCode = 500 } = {}) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.details = details;
    this.statusCode = statusCode;
  }
}

export function validationError(zodError) {
  return new AppError("Check the highlighted fields and try again.", {
    code: "VALIDATION_ERROR",
    details: zodError.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
    statusCode: 400,
  });
}
