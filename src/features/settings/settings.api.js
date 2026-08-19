import { apiClient } from "../../services/api/client.js";

function settingsFrom(response) {
  return response.data.settings;
}

export async function getSettings() {
  return settingsFrom(await apiClient.get("/settings"));
}

export async function updateSettings(changes) {
  return settingsFrom(await apiClient.patch("/settings", changes));
}
