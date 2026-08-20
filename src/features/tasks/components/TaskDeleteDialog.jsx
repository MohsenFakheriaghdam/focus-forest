import { Button } from "../../../components/ui/Button.jsx";
import { Dialog } from "../../../components/ui/Dialog.jsx";
import { Spinner } from "../../../components/ui/Spinner.jsx";
import { domainErrorMessage } from "../../subjects/subjects.errors.js";
import { useDeleteTaskMutation } from "../tasks.queries.js";

export function TaskDeleteDialog({ onClose, onDeleted, returnFocusRef, task }) {
  const mutation = useDeleteTaskMutation();
  const handleDelete = async () => {
    try {
      await mutation.mutateAsync(task.id);
      onDeleted();
    } catch {
      // The safe server error is rendered below.
    }
  };

  return (
    <Dialog
      description={`Permanently delete ${task.title}? Completion history for this task will also be lost. This cannot be undone.`}
      onClose={onClose}
      open={Boolean(task)}
      returnFocusRef={returnFocusRef}
      title="Delete task"
    >
      {mutation.isError ? <p className="mb-4 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{domainErrorMessage(mutation.error)}</p> : null}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button disabled={mutation.isPending} onClick={onClose} variant="secondary">Cancel</Button>
        <Button disabled={mutation.isPending} onClick={handleDelete} variant="danger">
          {mutation.isPending ? <><Spinner label="Deleting task" />Deleting…</> : "Delete permanently"}
        </Button>
      </div>
    </Dialog>
  );
}
