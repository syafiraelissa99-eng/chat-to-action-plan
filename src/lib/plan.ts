export type Priority = "high" | "medium" | "low";

export interface Task {
  id: string;
  title: string;
  assignee: string | null;
  deadline: string | null;
  priority: Priority;
  notes: string | null;
  completed: boolean;
}

export interface ActionPlan {
  summary: string;
  language: string;
  tasks: Task[];
  decisions: string[];
  missingInfo: string[];
  createdAt: string;
}

export function planToMarkdown(plan: ActionPlan): string {
  const done = plan.tasks.filter((t) => t.completed).length;
  const lines: string[] = [
    "# OneTap Action Plan",
    "",
    `_Generated ${new Date(plan.createdAt).toLocaleString()} · ${done}/${plan.tasks.length} tasks done_`,
    "",
    "## Summary",
    plan.summary,
    "",
    "## Tasks",
  ];
  if (plan.tasks.length === 0) lines.push("- None");
  for (const t of plan.tasks) {
    const meta = [
      `Owner: ${t.assignee ?? "Unassigned"}`,
      `Due: ${t.deadline ?? "Not specified"}`,
      `Priority: ${t.priority}`,
    ].join(" · ");
    lines.push(`- [${t.completed ? "x" : " "}] ${t.title} (${meta})`);
    if (t.notes) lines.push(`  - ${t.notes}`);
  }
  lines.push("", "## Key decisions");
  lines.push(...(plan.decisions.length ? plan.decisions.map((d) => `- ${d}`) : ["- None"]));
  lines.push("", "## Missing or unclear information");
  lines.push(...(plan.missingInfo.length ? plan.missingInfo.map((d) => `- ${d}`) : ["- None"]));
  return lines.join("\n");
}

export const SAMPLE_CONVERSATION = `[08/12, 9:02 AM] Aisyah: Guys, hackathon submission due this Friday 5pm ok!! 😭
[08/12, 9:03 AM] Daniel: noted. I'll settle the pitch deck, need the final logo first tho
[08/12, 9:05 AM] Aisyah: Hafiz boleh tak siapkan logo by Wednesday?
[08/12, 9:07 AM] Hafiz: ok boleh, nanti I send 3 options
[08/12, 9:10 AM] Mei Ling: We decided to use Supabase right? Not Firebase
[08/12, 9:11 AM] Daniel: yes confirm Supabase. final.
[08/12, 9:15 AM] Aisyah: someone kena record demo video jugak
[08/12, 9:16 AM] Mei Ling: I can do the backend API, tapi siapa nak test the mobile view?
[08/12, 9:20 AM] Aisyah: ok also jangan lupa book meeting room for rehearsal
[08/12, 9:22 AM] Daniel: rehearsal Thursday night kot? not sure what time
[08/12, 9:25 AM] Hafiz: btw budget for domain is RM50 max, agreed?
[08/12, 9:26 AM] Aisyah: agreed 👍`;
