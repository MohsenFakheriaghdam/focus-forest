import { useState } from "react";
import { createTaskSchema } from "../../../../shared/tasks.js";
import { Button } from "../../../components/ui/Button.jsx";
import { Dialog } from "../../../components/ui/Dialog.jsx";
import { Input } from "../../../components/ui/Input.jsx";
import { Select } from "../../../components/ui/Select.jsx";
import { Spinner } from "../../../components/ui/Spinner.jsx";
import { Textarea } from "../../../components/ui/Textarea.jsx";
import { domainErrorMessage, fieldsFromApiError } from "../../subjects/subjects.errors.js";
import { useCreateTaskMutation, useUpdateTaskMutation } from "../tasks.queries.js";

function issuesByField(error) {
  return Object.fromEntries(error.issues.map((issue) => [issue.path[0], issue.message]));
}

export function TaskFormDialog({ onClose, onSaved, open, returnFocusRef, subjects, task }) {
  const createMutation = useCreateTaskMutation();
  const updateMutation = useUpdateTaskMutation();
  const mutation = task ? updateMutation : createMutation;
  const [values, setValues] = useState(() => ({
    title: task?.title ?? "",
    description: task?.description ?? "",
    subjectId: task?.subjectId ?? "",
    priority: task?.priority ?? "medium",
    dueDate: task?.dueDate ?? "",
  }));
  const [errors, setErrors] = useState({});

  const setField = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    mutation.reset();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const result = createTaskSchema.safeParse({
      title: values.title,
      description: values.description || null,
      subjectId: values.subjectId || null,
      priority: values.priority,
      dueDate: values.dueDate || null,
    });
    if (!result.success) {
      setErrors(issuesByField(result.error));
      return;
    }

    try {
      const saved = task
        ? await updateMutation.mutateAsync({ id: task.id, changes: result.data })
        : await createMutation.mutateAsync(result.data);
      onSaved(saved);
    } catch (error) {
      setErrors(fieldsFromApiError(error));
    }
  };

  return (
    <Dialog
      description={task ? "Update task details. Completion and archive state use their own actions." : "Add a clear next action, with or without a subject."}
      onClose={onClose}
      open={open}
      returnFocusRef={returnFocusRef}
      title={task ? "Edit task" : "Create task"}
    >
      <form className="grid gap-4" noValidate onSubmit={handleSubmit}>
        <Input autoFocus data-dialog-initial-focus error={errors.title} label="Title" maxLength="160" onChange={setField("title")} value={values.title} />
        <Textarea error={errors.description} label="Description (optional)" maxLength="2000" onChange={setField("description")} value={values.description} />
        <Select error={errors.subjectId} label="Subject (optional)" onChange={setField("subjectId")} value={values.subjectId}>
          <option value="">No subject</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>{subject.name}{subject.isArchived ? " (archived)" : ""}</option>
          ))}
        </Select>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select error={errors.priority} label="Priority" onChange={setField("priority")} value={values.priority}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </Select>
          <Input error={errors.dueDate} label="Due date (optional)" onChange={setField("dueDate")} type="date" value={values.dueDate} />
        </div>
        {mutation.isError ? <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{domainErrorMessage(mutation.error)}</p> : null}
        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <Button disabled={mutation.isPending} onClick={onClose} variant="secondary">Cancel</Button>
          <Button disabled={mutation.isPending} type="submit">
            {mutation.isPending ? <><Spinner label="Saving task" />Saving…</> : task ? "Save changes" : "Create task"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
