import { apiClient } from "../../services/api/client.js";

const taskFrom = (response) => response.data.task;

export async function getTasks(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== ""),
  );
  return (await apiClient.get(`/tasks?${query}`)).data.tasks;
}

export async function getTask(id) { return taskFrom(await apiClient.get(`/tasks/${id}`)); }
export async function createTask(input) { return taskFrom(await apiClient.post("/tasks", input)); }
export async function updateTask({ id, changes }) { return taskFrom(await apiClient.patch(`/tasks/${id}`, changes)); }
export async function completeTask(id) { return taskFrom(await apiClient.post(`/tasks/${id}/complete`)); }
export async function reopenTask(id) { return taskFrom(await apiClient.post(`/tasks/${id}/reopen`)); }
export async function archiveTask(id) { return taskFrom(await apiClient.post(`/tasks/${id}/archive`)); }
export async function restoreTask(id) { return taskFrom(await apiClient.post(`/tasks/${id}/restore`)); }
export async function deleteTask(id) { return (await apiClient.delete(`/tasks/${id}`)).data; }
export async function reorderTasks(orderedIds) {
  return (await apiClient.post("/tasks/reorder", { orderedIds })).data.tasks;
}
