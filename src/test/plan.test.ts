import { planToMarkdown } from "@/lib/plan";

test("missing owner and deadline are shown as unknown, never invented", () => {
  const md = planToMarkdown({
    summary: "s", language: "English", decisions: [], missingInfo: [], createdAt: new Date().toISOString(),
    tasks: [{ id: "1", title: "Record demo", assignee: null, deadline: null, priority: "medium", notes: null, completed: false }],
  });
  expect(md).toContain("Owner: Unassigned");
  expect(md).toContain("Due: Not specified");
});
