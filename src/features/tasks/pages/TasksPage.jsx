import { useMemo, useRef, useState } from "react";
import { DEFAULT_SETTINGS } from "../../../../shared/settings.js";
import { EmptyState, ErrorState, LoadingState } from "../../../components/ui/AsyncStates.jsx";
import { Button } from "../../../components/ui/Button.jsx";
import { Input } from "../../../components/ui/Input.jsx";
import { Select } from "../../../components/ui/Select.jsx";
import { useSettingsQuery } from "../../settings/settings.queries.js";
import { useSubjectsQuery } from "../../subjects/subjects.queries.js";
import { domainErrorMessage } from "../../subjects/subjects.errors.js";
import { TaskCard } from "../components/TaskCard.jsx";
import { TaskDeleteDialog } from "../components/TaskDeleteDialog.jsx";
import { TaskFormDialog } from "../components/TaskFormDialog.jsx";
import {
  useArchiveTaskMutation,
  useCompleteTaskMutation,
  useReopenTaskMutation,
  useReorderTasksMutation,
  useRestoreTaskMutation,
  useTasksQuery,
} from "../tasks.queries.js";

const statusLabels = { active: "Active", completed: "Completed", archived: "Archived" };

export function TasksPage() {
  const [status, setStatus] = useState("active");
  const [subjectId, setSubjectId] = useState("");
  const [priority, setPriority] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [editor, setEditor] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState(null);
  const dialogTriggerRef = useRef(null);
  const filters = useMemo(() => ({
    status,
    ...(subjectId ? { subjectId } : {}),
    ...(priority ? { priority } : {}),
    ...(dueDate ? { dueDate } : {}),
  }), [dueDate, priority, status, subjectId]);
  const tasksQuery = useTasksQuery(filters);
  const subjectsQuery = useSubjectsQuery("all");
  const settingsQuery = useSettingsQuery();
  const completeMutation = useCompleteTaskMutation();
  const reopenMutation = useReopenTaskMutation();
  const archiveMutation = useArchiveTaskMutation();
  const restoreMutation = useRestoreTaskMutation();
  const reorderMutation = useReorderTasksMutation();
  const busy = [completeMutation, reopenMutation, archiveMutation, restoreMutation, reorderMutation]
    .some((mutation) => mutation.isPending);
  const unfilteredActive = status === "active" && !subjectId && !priority && !dueDate;

  const runAction = async (mutation, task, successMessage) => {
    setActionError(null);
    try {
      await mutation.mutateAsync(task.id);
      setMessage(successMessage);
    } catch (error) {
      setActionError(error);
    }
  };

  const moveTask = async (task, offset) => {
    const index = tasksQuery.data.findIndex((item) => item.id === task.id);
    const orderedIds = tasksQuery.data.map((item) => item.id);
    [orderedIds[index], orderedIds[index + offset]] = [orderedIds[index + offset], orderedIds[index]];
    setActionError(null);
    try {
      await reorderMutation.mutateAsync(orderedIds);
      setMessage(`${task.title} moved ${offset < 0 ? "up" : "down"}.`);
    } catch (error) {
      setActionError(error);
    }
  };

  const emptyTitle = status === "active" ? "No tasks yet" : `No ${status} tasks`;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-label text-primary">Clear next actions</p>
          <h1 className="mt-2 text-page-title">Tasks</h1>
          <p className="mt-3 max-w-2xl text-body text-muted">Plan work independently or connect it to a subject.</p>
        </div>
        <Button
          data-page-primary-action
          onClick={(event) => {
            dialogTriggerRef.current = event.currentTarget;
            setEditor({ task: null });
          }}
        >
          Create task
        </Button>
      </div>

      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Task status filter">
        {Object.entries(statusLabels).map(([value, label]) => (
          <Button
            aria-pressed={status === value}
            key={value}
            onClick={() => setStatus(value)}
            size="sm"
            variant={status === value ? "primary" : "secondary"}
          >
            {label}
          </Button>
        ))}
      </div>

      <div className="mt-4 grid gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-3">
        <Select label="Subject filter" onChange={(event) => setSubjectId(event.target.value)} value={subjectId}>
          <option value="">All subjects</option>
          <option value="none">No subject</option>
          {(subjectsQuery.data ?? []).map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
        </Select>
        <Select label="Priority filter" onChange={(event) => setPriority(event.target.value)} value={priority}>
          <option value="">All priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </Select>
        <Input label="Due date filter" onChange={(event) => setDueDate(event.target.value)} type="date" value={dueDate} />
      </div>

      <p aria-live="polite" className="mt-4 min-h-5 text-sm font-medium text-success">{message}</p>
      {actionError ? <p className="mt-2 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{domainErrorMessage(actionError)}</p> : null}

      <div className="mt-4">
        {tasksQuery.isPending ? <LoadingState label="Loading tasks…" /> : null}
        {tasksQuery.isError ? <ErrorState description="Your tasks could not be loaded." onRetry={() => tasksQuery.refetch()} title="We could not load tasks" /> : null}
        {tasksQuery.isSuccess && tasksQuery.data.length === 0 ? (
          <EmptyState
            action={status === "active" ? (
              <Button onClick={(event) => {
                dialogTriggerRef.current = event.currentTarget;
                setEditor({ task: null });
              }}>
                Create your first task
              </Button>
            ) : null}
            description={status === "active" ? "Tasks can stand alone or belong to a subject." : `${statusLabels[status]} tasks will appear here.`}
            title={emptyTitle}
          />
        ) : null}
        {tasksQuery.isSuccess && tasksQuery.data.length > 0 ? (
          <div className="grid gap-4">
            {tasksQuery.data.map((task, index) => (
              <TaskCard
                busy={busy}
                canMoveDown={index < tasksQuery.data.length - 1}
                canMoveUp={index > 0}
                dateFormat={settingsQuery.data?.dateFormat ?? DEFAULT_SETTINGS.dateFormat}
                key={task.id}
                onArchive={(item) => runAction(archiveMutation, item, `${item.title} archived.`)}
                onDelete={(item, trigger) => {
                  dialogTriggerRef.current = trigger;
                  setDeleteTarget(item);
                }}
                onEdit={(item, trigger) => {
                  dialogTriggerRef.current = trigger;
                  setEditor({ task: item });
                }}
                onMoveDown={unfilteredActive ? (item) => moveTask(item, 1) : undefined}
                onMoveUp={unfilteredActive ? (item) => moveTask(item, -1) : undefined}
                onRestore={(item) => runAction(restoreMutation, item, `${item.title} restored.`)}
                onToggleComplete={(item) => item.status === "completed"
                  ? runAction(reopenMutation, item, `${item.title} reopened.`)
                  : runAction(completeMutation, item, `${item.title} completed.`)}
                task={task}
              />
            ))}
          </div>
        ) : null}
      </div>

      {editor ? (
        <TaskFormDialog
          key={editor.task?.id ?? "new-task"}
          onClose={() => setEditor(null)}
          onSaved={(task) => {
            setEditor(null);
            setMessage(`${task.title} saved.`);
          }}
          open
          returnFocusRef={dialogTriggerRef}
          subjects={subjectsQuery.data ?? []}
          task={editor.task}
        />
      ) : null}
      {deleteTarget ? (
        <TaskDeleteDialog
          onClose={() => setDeleteTarget(null)}
          onDeleted={() => {
            setMessage(`${deleteTarget.title} deleted.`);
            setDeleteTarget(null);
          }}
          returnFocusRef={dialogTriggerRef}
          task={deleteTarget}
        />
      ) : null}
    </div>
  );
}
