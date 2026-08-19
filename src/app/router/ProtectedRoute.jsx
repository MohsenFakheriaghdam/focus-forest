import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useCurrentUser } from "../../features/auth/auth.queries.js";
import { AuthErrorState, AuthLoadingState } from "../../features/auth/components/AuthGateState.jsx";

export function ProtectedRoute({ children }) {
  const location = useLocation();
  const currentUser = useCurrentUser();

  if (currentUser.isPending) return <AuthLoadingState />;
  if (currentUser.isError) return <AuthErrorState onRetry={() => currentUser.refetch()} />;

  if (!currentUser.data) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return children ?? <Outlet />;
}
