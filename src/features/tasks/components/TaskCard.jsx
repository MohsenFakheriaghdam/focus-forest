import { Badge } from "../../../components/ui/Badge.jsx";
import { Button } from "../../../components/ui/Button.jsx";
import { Card } from "../../../components/ui/Card.jsx";
import { formatCalendarDate } from "../../../utils/dateTime.js";
import { SUBJECT_COLOR_CLASSES, SUBJECT_ICON_MARKS } from "../../subjects/subjectAppearance.js";

const priorityVariant = { low: "neutral", medium: "primary", high: "warning" };

export function TaskCard({
  busy,
  canMoveDown,
  canMoveUp,
  dateFormat,
  onArchive,
  onDelete,
  onEdit,
  onMoveDown,
  onMoveUp,
  onToggleComplete,
  onRestore,
  task,
}) {
  return (
    <Card className="flex flex-col gap-4 sm:flex-row sm:items-start">
      {task.status !== "archived" ? (
        <input
          aria-label={task.status === "completed" ? `Reopen ${task.title}` : `Complete ${task.title}`}
          checked={task.status === "completed"}
          className="mt-1 size-5 shrink-0 accent-primary"
          disabled={busy}
          onChange={() => onToggleComplete(task)}
          type="checkbox"
        />
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className={`text-base font-semibold break-words ${task.status === "completed" ? "text-muted line-through" : "text-foreground"}`}>{task.title}</h2>
          <Badge variant={priorityVariant[task.priority]}>{task.priority}</Badge>
          {task.status !== "active" ? <Badge variant="neutral">{task.status}</Badge> : null}
        </div>
        {task.description ? <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">{task.description}</p> : null}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-small text-muted">
          {task.subject ? (
            <span className="inline-flex items-center gap-2">
              <span aria-hidden="true" className={`grid size-6 place-items-center rounded-lg border text-[0.6rem] font-bold ${SUBJECT_COLOR_CLASSES[task.subject.color]}`}>{SUBJECT_ICON_MARKS[task.subject.icon]}</span>
              {task.subject.name}{task.subject.isArchived ? " (archived)" : ""}
            </span>
          ) : <span>No subject</span>}
          {task.dueDate ? <span>Due {formatCalendarDate(task.dueDate, dateFormat)}</span> : null}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button disabled={busy} onClick={(event) => onEdit(task, event.currentTarget)} size="sm" variant="secondary">Edit</Button>
          {task.status === "archived" ? (
            <Button disabled={busy} onClick={() => onRestore(task)} size="sm" variant="secondary">Restore</Button>
          ) : (
            <Button disabled={busy} onClick={() => onArchive(task)} size="sm" variant="secondary">Archive</Button>
          )}
          <Button disabled={busy} onClick={(event) => onDelete(task, event.currentTarget)} size="sm" variant="danger">Delete</Button>
          {onMoveUp ? (
            <span className="inline-flex gap-2">
              <Button aria-label={`Move ${task.title} up`} disabled={busy || !canMoveUp} onClick={() => onMoveUp(task)} size="sm" variant="ghost">↑</Button>
              <Button aria-label={`Move ${task.title} down`} disabled={busy || !canMoveDown} onClick={() => onMoveDown(task)} size="sm" variant="ghost">↓</Button>
            </span>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
