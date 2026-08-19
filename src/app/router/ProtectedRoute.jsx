import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ACCESS_STATE } from "./accessState.js";

export function ProtectedRoute({
  access = ACCESS_STATE.UNCONFIGURED,
  redirectTo = "/login",
  children,
}) {
  const location = useLocation();

  if (access === ACCESS_STATE.DENIED) {
    return <Navigate to={redirectTo} replace state={{ from: location.pathname }} />;
  }

  return children ?? <Outlet />;
}
