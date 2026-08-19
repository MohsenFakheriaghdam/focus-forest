import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { loginRequestSchema, issuesByField } from "../../../../shared/auth.js";
import { Button } from "../../../components/ui/Button.jsx";
import { Input } from "../../../components/ui/Input.jsx";
import { Spinner } from "../../../components/ui/Spinner.jsx";
import { authErrorMessage } from "../auth.errors.js";
import { useCurrentUser, useLogin } from "../auth.queries.js";
import { safeAuthDestination } from "../auth.redirect.js";
import { AuthCard } from "../components/AuthCard.jsx";
import { AuthErrorState, AuthLoadingState } from "../components/AuthGateState.jsx";

export function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const currentUser = useCurrentUser();
  const loginMutation = useLogin();
  const [fields, setFields] = useState({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const destination = safeAuthDestination(location.state);

  if (currentUser.isPending) return <AuthLoadingState />;
  if (currentUser.isError) return <AuthErrorState onRetry={() => currentUser.refetch()} />;
  if (currentUser.data) return <Navigate replace to={destination} />;

  const updateField = (field) => (event) => {
    setFields((current) => ({ ...current, [field]: event.target.value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    loginMutation.reset();
    const parsed = loginRequestSchema.safeParse(fields);
    if (!parsed.success) {
      setFieldErrors(issuesByField(parsed.error));
      return;
    }

    try {
      await loginMutation.mutateAsync(parsed.data);
      navigate(destination, { replace: true });
    } catch {
      // The mutation error is rendered below using a safe, centralized message.
    }
  };

  return (
    <AuthCard
      description="Continue to your protected Focus Forest workspace."
      footer={<><span>New to Focus Forest? </span><Link className="font-semibold text-primary-strong hover:underline" state={location.state} to="/register">Create an account</Link></>}
      title="Welcome back"
    >
      <form className="grid gap-4" noValidate onSubmit={handleSubmit}>
        <Input
          autoComplete="email"
          error={fieldErrors.email}
          label="Email"
          name="email"
          onChange={updateField("email")}
          type="email"
          value={fields.email}
        />
        <Input
          autoComplete="current-password"
          error={fieldErrors.password}
          label="Password"
          name="password"
          onChange={updateField("password")}
          type="password"
          value={fields.password}
        />
        {loginMutation.isError ? (
          <p className="rounded-xl bg-danger-soft px-3.5 py-3 text-sm text-danger" role="alert">
            {authErrorMessage(loginMutation.error)}
          </p>
        ) : null}
        <Button className="mt-1 w-full" disabled={loginMutation.isPending} type="submit">
          {loginMutation.isPending ? <><Spinner label="Logging in" />Logging in…</> : "Log in"}
        </Button>
      </form>
    </AuthCard>
  );
}
