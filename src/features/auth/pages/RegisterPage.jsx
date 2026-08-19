import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { issuesByField, registrationFormSchema } from "../../../../shared/auth.js";
import { Button } from "../../../components/ui/Button.jsx";
import { Input } from "../../../components/ui/Input.jsx";
import { Spinner } from "../../../components/ui/Spinner.jsx";
import { authErrorMessage } from "../auth.errors.js";
import { useCurrentUser, useRegister } from "../auth.queries.js";
import { safeAuthDestination } from "../auth.redirect.js";
import { AuthCard } from "../components/AuthCard.jsx";
import { AuthErrorState, AuthLoadingState } from "../components/AuthGateState.jsx";
import { detectBrowserTimezone } from "../../settings/settings.timezones.js";

export function RegisterPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const currentUser = useCurrentUser();
  const registerMutation = useRegister();
  const [fields, setFields] = useState({ email: "", password: "", confirmPassword: "" });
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
    registerMutation.reset();
    const parsed = registrationFormSchema.safeParse(fields);
    if (!parsed.success) {
      setFieldErrors(issuesByField(parsed.error));
      return;
    }

    try {
      await registerMutation.mutateAsync({
        email: parsed.data.email,
        password: parsed.data.password,
        timezone: detectBrowserTimezone(),
      });
      navigate(destination, { replace: true });
    } catch {
      // The mutation error is rendered below using a safe, centralized message.
    }
  };

  return (
    <AuthCard
      description="Create the account that will own your future Focus Forest data."
      footer={<><span>Already have an account? </span><Link className="font-semibold text-primary-strong hover:underline" state={location.state} to="/login">Log in</Link></>}
      title="Create your account"
    >
      <form className="grid gap-4" noValidate onSubmit={handleSubmit}>
        <Input autoComplete="email" error={fieldErrors.email} label="Email" name="email" onChange={updateField("email")} type="email" value={fields.email} />
        <Input autoComplete="new-password" description="Use 10–128 characters." error={fieldErrors.password} label="Password" name="password" onChange={updateField("password")} type="password" value={fields.password} />
        <Input autoComplete="new-password" error={fieldErrors.confirmPassword} label="Confirm password" name="confirmPassword" onChange={updateField("confirmPassword")} type="password" value={fields.confirmPassword} />
        {registerMutation.isError ? (
          <p className="rounded-xl bg-danger-soft px-3.5 py-3 text-sm text-danger" role="alert">
            {authErrorMessage(registerMutation.error)}
          </p>
        ) : null}
        <Button className="mt-1 w-full" disabled={registerMutation.isPending} type="submit">
          {registerMutation.isPending ? <><Spinner label="Creating account" />Creating account…</> : "Create account"}
        </Button>
      </form>
    </AuthCard>
  );
}
