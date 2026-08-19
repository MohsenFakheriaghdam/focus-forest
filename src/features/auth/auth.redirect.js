export function safeAuthDestination(locationState, fallback = "/dashboard") {
  const destination = locationState?.from;
  if (typeof destination !== "string") return fallback;
  if (!destination.startsWith("/") || destination.startsWith("//")) return fallback;
  return destination;
}
