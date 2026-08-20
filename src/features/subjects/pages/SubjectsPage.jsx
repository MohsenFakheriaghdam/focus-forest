import { useRef, useState } from "react";
import { EmptyState, ErrorState, LoadingState } from "../../../components/ui/AsyncStates.jsx";
import { Button } from "../../../components/ui/Button.jsx";
import { SubjectCard } from "../components/SubjectCard.jsx";
import { SubjectDeleteDialog } from "../components/SubjectDeleteDialog.jsx";
import { SubjectFormDialog } from "../components/SubjectFormDialog.jsx";
import { domainErrorMessage } from "../subjects.errors.js";
import {
  useArchiveSubjectMutation,
  useRestoreSubjectMutation,
  useSubjectsQuery,
} from "../subjects.queries.js";

export function SubjectsPage() {
  const [filter, setFilter] = useState("active");
  const [editor, setEditor] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState(null);
  const dialogTriggerRef = useRef(null);
  const subjectsQuery = useSubjectsQuery(filter);
  const archiveMutation = useArchiveSubjectMutation();
  const restoreMutation = useRestoreSubjectMutation();
  const busy = archiveMutation.isPending || restoreMutation.isPending;

  const runAction = async (mutation, subject, successMessage) => {
    setActionError(null);
    try {
      await mutation.mutateAsync(subject.id);
      setMessage(successMessage);
    } catch (error) {
      setActionError(error);
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-label text-primary">Organize your work</p>
          <h1 className="mt-2 text-page-title">Subjects</h1>
          <p className="mt-3 max-w-2xl text-body text-muted">Create calm, durable areas for related tasks.</p>
        </div>
        <Button
          data-page-primary-action
          onClick={(event) => {
            dialogTriggerRef.current = event.currentTarget;
            setEditor({ subject: null });
          }}
        >
          Create subject
        </Button>
      </div>

      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Subject list filter">
        {["active", "archived"].map((value) => (
          <Button
            aria-pressed={filter === value}
            key={value}
            onClick={() => setFilter(value)}
            size="sm"
            variant={filter === value ? "primary" : "secondary"}
          >
            {value === "active" ? "Active" : "Archived"}
          </Button>
        ))}
      </div>

      <p aria-live="polite" className="mt-4 min-h-5 text-sm font-medium text-success">{message}</p>
      {actionError ? <p className="mt-2 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{domainErrorMessage(actionError)}</p> : null}

      <div className="mt-4">
        {subjectsQuery.isPending ? <LoadingState label="Loading subjects…" /> : null}
        {subjectsQuery.isError ? <ErrorState description="Your subjects could not be loaded." onRetry={() => subjectsQuery.refetch()} title="We could not load subjects" /> : null}
        {subjectsQuery.isSuccess && subjectsQuery.data.length === 0 ? (
          <EmptyState
            action={filter === "active" ? (
              <Button onClick={(event) => {
                dialogTriggerRef.current = event.currentTarget;
                setEditor({ subject: null });
              }}>
                Create your first subject
              </Button>
            ) : null}
            description={filter === "active" ? "Subjects keep related tasks together without adding clutter." : "Subjects you archive will appear here."}
            title={filter === "active" ? "No subjects yet" : "No archived subjects"}
          />
        ) : null}
        {subjectsQuery.isSuccess && subjectsQuery.data.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {subjectsQuery.data.map((subject) => (
              <SubjectCard
                busy={busy}
                key={subject.id}
                onArchive={(item) => runAction(archiveMutation, item, `${item.name} archived.`)}
                onDelete={(item, trigger) => {
                  dialogTriggerRef.current = trigger;
                  setDeleteTarget(item);
                }}
                onEdit={(item, trigger) => {
                  dialogTriggerRef.current = trigger;
                  setEditor({ subject: item });
                }}
                onRestore={(item) => runAction(restoreMutation, item, `${item.name} restored.`)}
                subject={subject}
              />
            ))}
          </div>
        ) : null}
      </div>

      {editor ? (
        <SubjectFormDialog
          key={editor.subject?.id ?? "new-subject"}
          onClose={() => setEditor(null)}
          onSaved={(subject) => {
            setEditor(null);
            setMessage(`${subject.name} saved.`);
          }}
          open
          returnFocusRef={dialogTriggerRef}
          subject={editor.subject}
        />
      ) : null}
      {deleteTarget ? (
        <SubjectDeleteDialog
          onClose={() => setDeleteTarget(null)}
          onDeleted={() => {
            setMessage(`${deleteTarget.name} deleted.`);
            setDeleteTarget(null);
          }}
          returnFocusRef={dialogTriggerRef}
          subject={deleteTarget}
        />
      ) : null}
    </div>
  );
}
