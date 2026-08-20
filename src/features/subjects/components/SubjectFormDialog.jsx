import { useState } from "react";
import { createSubjectSchema } from "../../../../shared/subjects.js";
import { Button } from "../../../components/ui/Button.jsx";
import { Dialog } from "../../../components/ui/Dialog.jsx";
import { Input } from "../../../components/ui/Input.jsx";
import { Select } from "../../../components/ui/Select.jsx";
import { Spinner } from "../../../components/ui/Spinner.jsx";
import { Textarea } from "../../../components/ui/Textarea.jsx";
import { SUBJECT_COLOR_LABELS, SUBJECT_ICON_LABELS } from "../subjectAppearance.js";
import { domainErrorMessage, fieldsFromApiError } from "../subjects.errors.js";
import { useCreateSubjectMutation, useUpdateSubjectMutation } from "../subjects.queries.js";

function issuesByField(error) {
  return Object.fromEntries(error.issues.map((issue) => [issue.path[0], issue.message]));
}

export function SubjectFormDialog({ onClose, onSaved, open, returnFocusRef, subject }) {
  const createMutation = useCreateSubjectMutation();
  const updateMutation = useUpdateSubjectMutation();
  const mutation = subject ? updateMutation : createMutation;
  const [values, setValues] = useState(() => ({
    name: subject?.name ?? "",
    description: subject?.description ?? "",
    icon: subject?.icon ?? "general",
    color: subject?.color ?? "forest",
  }));
  const [errors, setErrors] = useState({});

  const setField = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    mutation.reset();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const result = createSubjectSchema.safeParse({
      ...values,
      description: values.description || null,
    });
    if (!result.success) {
      setErrors(issuesByField(result.error));
      return;
    }

    try {
      const saved = subject
        ? await updateMutation.mutateAsync({ id: subject.id, changes: result.data })
        : await createMutation.mutateAsync(result.data);
      onSaved(saved);
    } catch (error) {
      setErrors(fieldsFromApiError(error));
    }
  };

  return (
    <Dialog
      description={subject ? "Update the subject details. Existing tasks stay connected." : "Add an area of study or focused work."}
      onClose={onClose}
      open={open}
      returnFocusRef={returnFocusRef}
      title={subject ? "Edit subject" : "Create subject"}
    >
      <form className="grid gap-4" noValidate onSubmit={handleSubmit}>
        <Input autoFocus data-dialog-initial-focus error={errors.name} label="Name" maxLength="80" onChange={setField("name")} value={values.name} />
        <Textarea error={errors.description} label="Description (optional)" maxLength="500" onChange={setField("description")} value={values.description} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select error={errors.icon} label="Icon" onChange={setField("icon")} value={values.icon}>
            {Object.entries(SUBJECT_ICON_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <Select error={errors.color} label="Color" onChange={setField("color")} value={values.color}>
            {Object.entries(SUBJECT_COLOR_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </div>
        {mutation.isError ? <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{domainErrorMessage(mutation.error)}</p> : null}
        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <Button disabled={mutation.isPending} onClick={onClose} variant="secondary">Cancel</Button>
          <Button disabled={mutation.isPending} type="submit">
            {mutation.isPending ? <><Spinner label="Saving subject" />Saving…</> : subject ? "Save changes" : "Create subject"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
