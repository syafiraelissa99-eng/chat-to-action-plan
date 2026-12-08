import { useState } from "react";
import { Calendar, Check, Pencil, Trash2, User, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { Priority, Task } from "@/lib/plan";

const priorityStyle: Record<Priority, string> = {
  high: "bg-destructive/10 text-destructive",
  medium: "bg-warning/15 text-foreground",
  low: "bg-muted text-muted-foreground",
};

export function TaskCard({
  task,
  onChange,
  onDelete,
}: {
  task: Task;
  onChange: (t: Task) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task);

  if (editing) {
    return (
      <div className="animate-rise space-y-3 rounded-2xl border border-ring/40 bg-card p-4 shadow-soft">
        <Input aria-label="Task title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
        <div className="grid gap-3 sm:grid-cols-3">
          <Input aria-label="Assignee" placeholder="Assignee" value={draft.assignee ?? ""} onChange={(e) => setDraft({ ...draft, assignee: e.target.value || null })} />
          <Input aria-label="Deadline" placeholder="Deadline" value={draft.deadline ?? ""} onChange={(e) => setDraft({ ...draft, deadline: e.target.value || null })} />
          <select
            aria-label="Priority"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            value={draft.priority}
            onChange={(e) => setDraft({ ...draft, priority: e.target.value as Priority })}
          >
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => { setDraft(task); setEditing(false); }}>
            <X /> Cancel
          </Button>
          <Button size="sm" disabled={!draft.title.trim()} onClick={() => { onChange({ ...draft, title: draft.title.trim() }); setEditing(false); }}>
            <Check /> Save
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={`group animate-rise flex items-start gap-3 rounded-2xl border bg-card p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-elegant ${task.completed ? "opacity-60" : ""}`}>
      <Checkbox
        aria-label={`Mark "${task.title}" as done`}
        className="mt-1 size-5 rounded-md"
        checked={task.completed}
        onCheckedChange={(v) => onChange({ ...task, completed: v === true })}
      />
      <div className="min-w-0 flex-1">
        <p className={`font-semibold leading-snug ${task.completed ? "line-through" : ""}`}>{task.title}</p>
        {task.notes && <p className="mt-1 text-sm text-muted-foreground">{task.notes}</p>}
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium">
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${task.assignee ? "bg-secondary text-secondary-foreground" : "border border-dashed text-muted-foreground"}`}>
            <User className="size-3" /> {task.assignee ?? "Unassigned"}
          </span>
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 ${task.deadline ? "bg-secondary text-secondary-foreground" : "border border-dashed text-muted-foreground"}`}>
            <Calendar className="size-3" /> {task.deadline ?? "No deadline"}
          </span>
          <span className={`rounded-full px-2.5 py-1 capitalize ${priorityStyle[task.priority]}`}>{task.priority}</span>
        </div>
      </div>
      <div className="flex shrink-0 gap-1">
        <Button variant="ghost" size="icon" aria-label="Edit task" onClick={() => { setDraft(task); setEditing(true); }}>
          <Pencil />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Delete task" className="hover:text-destructive" onClick={onDelete}>
          <Trash2 />
        </Button>
      </div>
    </div>
  );
}
