import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "../auth/auth.queries.js";
import {
  archiveTask,
  completeTask,
  createTask,
  deleteTask,
  getTask,
  getTasks,
  reopenTask,
  reorderTasks,
  restoreTask,
  updateTask,
} from "./tasks.api.js";

export const tasksQueryRoot = (userId) => ["tasks", userId];
export const tasksListQueryKey = (userId, filters) => [...tasksQueryRoot(userId), "list", filters];
export const taskQueryKey = (userId, id) => [...tasksQueryRoot(userId), "detail", id];

export function useTasksQuery(filters) {
  const currentUser = useCurrentUser();
  return useQuery({
    queryKey: tasksListQueryKey(currentUser.data?.id, filters),
    queryFn: () => getTasks(filters),
    enabled: Boolean(currentUser.data?.id),
    gcTime: 0,
  });
}

export function useTaskQuery(id) {
  const currentUser = useCurrentUser();
  return useQuery({
    queryKey: taskQueryKey(currentUser.data?.id, id),
    queryFn: () => getTask(id),
    enabled: Boolean(currentUser.data?.id && id),
    gcTime: 0,
  });
}

function useTaskMutation(mutationFn, { changesCounts = false } = {}) {
  const currentUser = useCurrentUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tasksQueryRoot(currentUser.data?.id) });
      if (changesCounts) {
        queryClient.invalidateQueries({ queryKey: ["subjects", currentUser.data?.id] });
      }
    },
  });
}

export function useCreateTaskMutation() { return useTaskMutation(createTask, { changesCounts: true }); }
export function useUpdateTaskMutation() { return useTaskMutation(updateTask, { changesCounts: true }); }
export function useCompleteTaskMutation() { return useTaskMutation(completeTask); }
export function useReopenTaskMutation() { return useTaskMutation(reopenTask); }
export function useArchiveTaskMutation() { return useTaskMutation(archiveTask); }
export function useRestoreTaskMutation() { return useTaskMutation(restoreTask); }
export function useDeleteTaskMutation() { return useTaskMutation(deleteTask, { changesCounts: true }); }
export function useReorderTasksMutation() { return useTaskMutation(reorderTasks); }
