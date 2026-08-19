import { env } from "../../lib/env.js";

export class ApiError extends Error {
  constructor(message, { code = "UNKNOWN_ERROR", details, status = 0 } = {}) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.details = details;
    this.status = status;
  }
}

function buildUrl(path) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${env.apiBaseUrl}${normalizedPath}`;
}

async function readResponseBody(response) {
  if (response.status === 204) return null;

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  return text || null;
}

function normalizeError(response, body) {
  const errorBody = body?.error && typeof body.error === "object" ? body.error : body;
  const serverMessage = errorBody && typeof errorBody === "object" ? errorBody.message : null;
  const serverCode = errorBody && typeof errorBody === "object" ? errorBody.code : null;

  return new ApiError(serverMessage || "The request could not be completed.", {
    code: serverCode || `HTTP_${response.status}`,
    details: errorBody && typeof errorBody === "object" ? errorBody.details : undefined,
    status: response.status,
  });
}

export async function apiRequest(path, options = {}) {
  const { body, headers, ...requestOptions } = options;
  const isFormData = body instanceof FormData;
  const response = await fetch(buildUrl(path), {
    ...requestOptions,
    body: isFormData || typeof body === "string" ? body : body ? JSON.stringify(body) : undefined,
    credentials: requestOptions.credentials ?? "include",
    headers: {
      Accept: "application/json",
      ...(!isFormData && body ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
  });
  const responseBody = await readResponseBody(response);

  if (!response.ok) {
    throw normalizeError(response, responseBody);
  }

  return responseBody;
}

export const apiClient = {
  delete: (path, options) => apiRequest(path, { ...options, method: "DELETE" }),
  get: (path, options) => apiRequest(path, { ...options, method: "GET" }),
  patch: (path, body, options) => apiRequest(path, { ...options, body, method: "PATCH" }),
  post: (path, body, options) => apiRequest(path, { ...options, body, method: "POST" }),
};
