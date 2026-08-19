import { ApiError, apiClient } from "../../services/api/client.js";

function userFrom(response) {
  return response.data.user;
}

export async function getCurrentUser() {
  try {
    return userFrom(await apiClient.get("/auth/me"));
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export async function login(credentials) {
  return userFrom(await apiClient.post("/auth/login", credentials));
}

export async function register(credentials) {
  return userFrom(await apiClient.post("/auth/register", credentials));
}

export async function logout() {
  await apiClient.post("/auth/logout");
}
