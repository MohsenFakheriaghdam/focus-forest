import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "../auth/auth.queries.js";
import { getSettings, updateSettings } from "./settings.api.js";

export const settingsQueryKey = (userId) => ["settings", "current-user", userId];

export function useSettingsQuery() {
  const currentUser = useCurrentUser();

  return useQuery({
    queryKey: settingsQueryKey(currentUser.data?.id),
    queryFn: getSettings,
    enabled: Boolean(currentUser.data?.id),
    gcTime: 0,
    staleTime: 5 * 60_000,
  });
}

export function useUpdateSettingsMutation() {
  const currentUser = useCurrentUser();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateSettings,
    onSuccess: (settings) =>
      queryClient.setQueryData(settingsQueryKey(currentUser.data?.id), settings),
  });
}
