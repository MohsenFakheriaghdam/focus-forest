import { useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_SETTINGS } from "../../../../shared/settings.js";
import { useTheme } from "../../../app/providers/theme.js";
import { ErrorState, LoadingState } from "../../../components/ui/AsyncStates.jsx";
import { Button } from "../../../components/ui/Button.jsx";
import { Input } from "../../../components/ui/Input.jsx";
import { Select } from "../../../components/ui/Select.jsx";
import { Spinner } from "../../../components/ui/Spinner.jsx";
import { SettingsCheckbox } from "../components/SettingsCheckbox.jsx";
import { SettingsSection } from "../components/SettingsSection.jsx";
import { settingsErrorMessage } from "../settings.errors.js";
import { formatDuration } from "../settings.formatters.js";
import {
  changedSettings,
  settingsToFormValues,
  validateSettingsForm,
} from "../settings.form.js";
import { useSettingsQuery, useUpdateSettingsMutation } from "../settings.queries.js";
import { availableTimezones, timezoneLabel } from "../settings.timezones.js";

function backendFieldErrors(error) {
  if (!Array.isArray(error?.details)) return {};
  return Object.fromEntries(
    error.details
      .filter((detail) => typeof detail.field === "string")
      .map((detail) => [detail.field, detail.message]),
  );
}

export function SettingsPage() {
  const settingsQuery = useSettingsQuery();

  if (settingsQuery.isError) {
    return (
      <ErrorState
        description="Your saved preferences are still safe. Try loading them again."
        onRetry={() => settingsQuery.refetch()}
        title="We could not load settings"
      />
    );
  }
  if (settingsQuery.isPending) return <LoadingState label="Loading settings…" />;

  return <SettingsForm settings={settingsQuery.data} />;
}

function SettingsForm({ settings }) {
  const { setTheme } = useTheme();
  const updateMutation = useUpdateSettingsMutation();
  const [values, setValues] = useState(() => settingsToFormValues(settings));
  const [fieldErrors, setFieldErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const confirmedThemeRef = useRef(settings.theme);

  useEffect(
    () => () => {
      if (confirmedThemeRef.current) setTheme(confirmedThemeRef.current);
    },
    [setTheme],
  );

  const isDirty = Boolean(
    values && settings && JSON.stringify(values) !== JSON.stringify(settingsToFormValues(settings)),
  );

  useEffect(() => {
    if (!isDirty) return undefined;
    const warnBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [isDirty]);

  const timezones = useMemo(
    () => availableTimezones(values.timezone),
    [values.timezone],
  );

  const updateValue = (field, value) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setSaved(false);
    updateMutation.reset();
    if (field === "theme") setTheme(value);
  };

  const save = async (payload) => {
    try {
      const confirmed = await updateMutation.mutateAsync(payload);
      setValues(settingsToFormValues(confirmed));
      setFieldErrors({});
      setSaved(true);
      confirmedThemeRef.current = confirmed.theme;
      setTheme(confirmed.theme);
      return true;
    } catch (error) {
      setFieldErrors(backendFieldErrors(error));
      setTheme(settings.theme);
      return false;
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const result = validateSettingsForm(values);
    if (!result.success) {
      setFieldErrors(result.errors);
      setSaved(false);
      return;
    }

    const changes = changedSettings(settings, result.data);
    if (Object.keys(changes).length > 0) await save(changes);
  };

  const handleReset = async () => {
    const confirmed = window.confirm(
      "Reset every preference to the Focus Forest defaults? Your account will not be affected.",
    );
    if (!confirmed) return;

    setValues(settingsToFormValues(DEFAULT_SETTINGS));
    setTheme(DEFAULT_SETTINGS.theme);
    await save(DEFAULT_SETTINGS);
  };

  const status = updateMutation.isPending
    ? "Saving…"
    : isDirty
      ? "Unsaved changes"
      : saved
        ? "Saved"
        : "All changes saved";

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-label text-primary">Personal preferences</p>
          <h1 className="mt-2 text-page-title">Settings</h1>
          <p className="mt-3 max-w-2xl text-body text-muted">
            Choose how Focus Forest should look and prepare for future study sessions.
          </p>
        </div>
        <p
          aria-live="polite"
          className={`text-sm font-semibold ${isDirty ? "text-warning" : "text-muted"}`}
        >
          {status}
        </p>
      </div>

      <form className="mt-8 grid gap-5" noValidate onSubmit={handleSubmit}>
        <SettingsSection
          description="Your saved theme follows you after sign-in. Public pages keep using a temporary device preference."
          title="Appearance"
        >
          <Select
            error={fieldErrors.theme}
            label="Theme"
            onChange={(event) => updateValue("theme", event.target.value)}
            value={values.theme}
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="system">System</option>
          </Select>
        </SettingsSection>

        <SettingsSection
          description="Dates and times will use these choices throughout future focus history and analytics."
          title="Time & Date"
        >
          <Select
            description="A curated list of IANA timezones, including your browser timezone."
            error={fieldErrors.timezone}
            label="Timezone"
            onChange={(event) => updateValue("timezone", event.target.value)}
            value={values.timezone}
          >
            {timezones.map((timezone) => (
              <option key={timezone} value={timezone}>{timezoneLabel(timezone)}</option>
            ))}
          </Select>
          <Select
            error={fieldErrors.timeFormat}
            label="Time format"
            onChange={(event) => updateValue("timeFormat", event.target.value)}
            value={values.timeFormat}
          >
            <option value="24h">24-hour</option>
            <option value="12h">12-hour</option>
          </Select>
          <Select
            error={fieldErrors.dateFormat}
            label="Date format"
            onChange={(event) => updateValue("dateFormat", event.target.value)}
            value={values.dateFormat}
          >
            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
            <option value="MM/DD/YYYY">MM/DD/YYYY</option>
          </Select>
        </SettingsSection>

        <SettingsSection
          description="These are personal targets in minutes. Progress tracking will be added in a later phase."
          title="Study Goals"
        >
          <Input
            description={`Current target: ${formatDuration(values.dailyStudyGoalMinutes)}`}
            error={fieldErrors.dailyStudyGoalMinutes}
            inputMode="numeric"
            label="Daily study goal (minutes)"
            max="1440"
            min="0"
            onChange={(event) => updateValue("dailyStudyGoalMinutes", event.target.value)}
            step="1"
            type="number"
            value={values.dailyStudyGoalMinutes}
          />
          <Input
            description={`Current target: ${formatDuration(values.weeklyStudyGoalMinutes)}`}
            error={fieldErrors.weeklyStudyGoalMinutes}
            inputMode="numeric"
            label="Weekly study goal (minutes)"
            max="10080"
            min="0"
            onChange={(event) => updateValue("weeklyStudyGoalMinutes", event.target.value)}
            step="1"
            type="number"
            value={values.weeklyStudyGoalMinutes}
          />
        </SettingsSection>

        <SettingsSection
          description="These values are defaults for future Pomodoro sessions. No timer runs from this page."
          title="Focus Timer Defaults"
        >
          <Input
            error={fieldErrors.defaultFocusDurationMinutes}
            label="Focus duration (minutes)"
            max="180"
            min="1"
            onChange={(event) => updateValue("defaultFocusDurationMinutes", event.target.value)}
            step="1"
            type="number"
            value={values.defaultFocusDurationMinutes}
          />
          <Input
            error={fieldErrors.defaultShortBreakMinutes}
            label="Short break (minutes)"
            max="60"
            min="1"
            onChange={(event) => updateValue("defaultShortBreakMinutes", event.target.value)}
            step="1"
            type="number"
            value={values.defaultShortBreakMinutes}
          />
          <Input
            error={fieldErrors.defaultLongBreakMinutes}
            label="Long break (minutes)"
            max="120"
            min="1"
            onChange={(event) => updateValue("defaultLongBreakMinutes", event.target.value)}
            step="1"
            type="number"
            value={values.defaultLongBreakMinutes}
          />
          <Input
            description="Number of focus intervals before a long break."
            error={fieldErrors.longBreakInterval}
            label="Long break interval"
            max="12"
            min="1"
            onChange={(event) => updateValue("longBreakInterval", event.target.value)}
            step="1"
            type="number"
            value={values.longBreakInterval}
          />
          <SettingsCheckbox
            checked={values.autoStartBreaks}
            description="Future breaks may begin automatically after a focus interval."
            label="Auto-start breaks"
            onChange={(event) => updateValue("autoStartBreaks", event.target.checked)}
          />
          <SettingsCheckbox
            checked={values.autoStartFocus}
            description="Future focus intervals may begin automatically after a break."
            label="Auto-start focus"
            onChange={(event) => updateValue("autoStartFocus", event.target.checked)}
          />
        </SettingsSection>

        {updateMutation.isError ? (
          <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
            {settingsErrorMessage(updateMutation.error)}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <Button
            disabled={updateMutation.isPending}
            onClick={handleReset}
            type="button"
            variant="secondary"
          >
            Reset to defaults
          </Button>
          <Button
            aria-label="Save changes"
            disabled={!isDirty || updateMutation.isPending}
            type="submit"
          >
            {updateMutation.isPending ? <><Spinner label="Saving settings" />Saving…</> : "Save changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
