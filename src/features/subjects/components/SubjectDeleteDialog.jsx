import { Button } from "../../../components/ui/Button.jsx";
import { Dialog } from "../../../components/ui/Dialog.jsx";
import { Spinner } from "../../../components/ui/Spinner.jsx";
import { domainErrorMessage } from "../subjects.errors.js";
import { useDeleteSubjectMutation } from "../subjects.queries.js";

export function SubjectDeleteDialog({ onClose, onDeleted, returnFocusRef, subject }) {
  const mutation = useDeleteSubjectMutation();
  const blocked = subject.taskCount > 0;

  const handleDelete = async () => {
    try {
      await mutation.mutateAsync(subject.id);
      onDeleted();
    } catch {
      // The safe server error is rendered in the dialog.
    }
  };

  return (
    <Dialog
      description={blocked
        ? `${subject.name} has ${subject.taskCount} ${subject.taskCount === 1 ? "task" : "tasks"}. Reassign or permanently delete those tasks before deleting this subject.`
        : `Permanently delete ${subject.name}? This cannot be undone.`}
      onClose={onClose}
      open={Boolean(subject)}
      returnFocusRef={returnFocusRef}
      title={blocked ? "Subject cannot be deleted yet" : "Delete subject"}
    >
      {mutation.isError ? <p className="mb-4 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{domainErrorMessage(mutation.error)}</p> : null}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button disabled={mutation.isPending} onClick={onClose} variant="secondary">{blocked ? "Close" : "Cancel"}</Button>
        {!blocked ? (
          <Button disabled={mutation.isPending} onClick={handleDelete} variant="danger">
            {mutation.isPending ? <><Spinner label="Deleting subject" />Deleting…</> : "Delete permanently"}
          </Button>
        ) : null}
      </div>
    </Dialog>
  );
}
