import { Badge } from "../../../components/ui/Badge.jsx";
import { Button } from "../../../components/ui/Button.jsx";
import { Card } from "../../../components/ui/Card.jsx";
import { SUBJECT_COLOR_CLASSES, SUBJECT_ICON_MARKS } from "../subjectAppearance.js";

export function SubjectCard({ busy, onArchive, onDelete, onEdit, onRestore, subject }) {
  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className={`grid size-12 shrink-0 place-items-center rounded-xl border text-sm font-bold ${SUBJECT_COLOR_CLASSES[subject.color]}`}
        >
          {SUBJECT_ICON_MARKS[subject.icon]}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-section-title break-words">{subject.name}</h2>
            {subject.isArchived ? <Badge variant="neutral">Archived</Badge> : null}
          </div>
          {subject.description ? <p className="mt-2 text-sm leading-6 text-muted">{subject.description}</p> : null}
        </div>
      </div>
      <p className="mt-5 text-small font-semibold text-muted">
        {subject.taskCount} {subject.taskCount === 1 ? "task" : "tasks"}
      </p>
      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <Button disabled={busy} onClick={(event) => onEdit(subject, event.currentTarget)} size="sm" variant="secondary">Edit</Button>
        {subject.isArchived ? (
          <Button disabled={busy} onClick={() => onRestore(subject)} size="sm" variant="secondary">Restore</Button>
        ) : (
          <Button disabled={busy} onClick={() => onArchive(subject)} size="sm" variant="secondary">Archive</Button>
        )}
        <Button disabled={busy} onClick={(event) => onDelete(subject, event.currentTarget)} size="sm" variant="danger">Delete</Button>
      </div>
    </Card>
  );
}
