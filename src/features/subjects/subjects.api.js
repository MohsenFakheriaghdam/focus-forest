import { apiClient } from "../../services/api/client.js";

const subjectFrom = (response) => response.data.subject;

export async function getSubjects(filter = "active") {
  return (await apiClient.get(`/subjects?filter=${encodeURIComponent(filter)}`)).data.subjects;
}

export async function getSubject(id) {
  return subjectFrom(await apiClient.get(`/subjects/${id}`));
}

export async function createSubject(input) {
  return subjectFrom(await apiClient.post("/subjects", input));
}

export async function updateSubject({ id, changes }) {
  return subjectFrom(await apiClient.patch(`/subjects/${id}`, changes));
}

export async function archiveSubject(id) {
  return subjectFrom(await apiClient.post(`/subjects/${id}/archive`));
}

export async function restoreSubject(id) {
  return subjectFrom(await apiClient.post(`/subjects/${id}/restore`));
}

export async function deleteSubject(id) {
  return (await apiClient.delete(`/subjects/${id}`)).data;
}
