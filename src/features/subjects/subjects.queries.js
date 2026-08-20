import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "../auth/auth.queries.js";
import {
  archiveSubject,
  createSubject,
  deleteSubject,
  getSubject,
  getSubjects,
  restoreSubject,
  updateSubject,
} from "./subjects.api.js";

export const subjectsQueryRoot = (userId) => ["subjects", userId];
export const subjectsListQueryKey = (userId, filter) => [...subjectsQueryRoot(userId), "list", filter];
export const subjectQueryKey = (userId, id) => [...subjectsQueryRoot(userId), "detail", id];

export function useSubjectsQuery(filter = "active") {
  const currentUser = useCurrentUser();
  return useQuery({
    queryKey: subjectsListQueryKey(currentUser.data?.id, filter),
    queryFn: () => getSubjects(filter),
    enabled: Boolean(currentUser.data?.id),
    gcTime: 0,
  });
}

export function useSubjectQuery(id) {
  const currentUser = useCurrentUser();
  return useQuery({
    queryKey: subjectQueryKey(currentUser.data?.id, id),
    queryFn: () => getSubject(id),
    enabled: Boolean(currentUser.data?.id && id),
    gcTime: 0,
  });
}

function useSubjectMutation(mutationFn) {
  const currentUser = useCurrentUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: subjectsQueryRoot(currentUser.data?.id) });
      queryClient.invalidateQueries({ queryKey: ["tasks", currentUser.data?.id] });
    },
  });
}

export function useCreateSubjectMutation() { return useSubjectMutation(createSubject); }
export function useUpdateSubjectMutation() { return useSubjectMutation(updateSubject); }
export function useArchiveSubjectMutation() { return useSubjectMutation(archiveSubject); }
export function useRestoreSubjectMutation() { return useSubjectMutation(restoreSubject); }
export function useDeleteSubjectMutation() { return useSubjectMutation(deleteSubject); }
