import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  AlertTriangle, CheckCircle2, ClipboardCopy, Download, ImagePlus, Languages, Loader2,
  Plus, RotateCcw, Sparkles, Wand2, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Logo } from "@/components/onetap/Logo";
import { TaskCard } from "@/components/onetap/TaskCard";
import { analyzeConversation } from "@/lib/analyze.functions";
import { SAMPLE_CONVERSATION, planToMarkdown, type ActionPlan, type Task } from "@/lib/plan";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "OneTap — Turn chaos into action" },
      { name: "description", content: "Paste a messy WhatsApp chat or meeting notes and get tasks, owners, deadlines and decisions in one tap." },
      { property: "og:title", content: "OneTap — Turn chaos into action" },
      { property: "og:description", content: "AI that turns messy chats and notes into an interactive action plan. English, Malay and mixed." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const STORAGE_KEY = "onetap.plan.v1";
const MAX_IMAGES = 4;

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read image")); };
    img.src = url;
  });
}

function Index() {
  const [text, setText] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [plan, setPlan] = useState<ActionPlan | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [newTask, setNewTask] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const analyze = useServerFn(analyzeConversation);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setPlan(JSON.parse(raw) as ActionPlan);
    } catch { /* ignore corrupt storage */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    if (plan) localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
    else localStorage.removeItem(STORAGE_KEY);
  }, [plan, loaded]);

  const mutation = useMutation({
    mutationFn: () => analyze({ data: { text, images } }),
    onSuccess: (res) => {
      if (!res.ok) { toast.error(res.error); return; }
      setPlan({
        ...res.plan,
        tasks: res.plan.tasks.map((t) => ({ ...t, id: crypto.randomUUID(), completed: false })),
        createdAt: new Date().toISOString(),
      });
      toast.success(`Found ${res.plan.tasks.length} task${res.plan.tasks.length === 1 ? "" : "s"}`);
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Something went wrong. Please try again."),
  });

  async function addFiles(files: FileList | null) {
    if (!files) return;
    const list = Array.from(files).filter((f) => f.type.startsWith("image/")).slice(0, MAX_IMAGES - images.length);
    try {
      const urls = await Promise.all(list.map(fileToDataUrl));
      setImages((prev) => [...prev, ...urls].slice(0, MAX_IMAGES));
    } catch { toast.error("One of the images couldn't be read."); }
  }

  const updateTask = (t: Task) => plan && setPlan({ ...plan, tasks: plan.tasks.map((x) => (x.id === t.id ? t : x)) });
  const deleteTask = (id: string) => plan && setPlan({ ...plan, tasks: plan.tasks.filter((x) => x.id !== id) });
  const addTask = () => {
    if (!plan || !newTask.trim()) return;
    setPlan({ ...plan, tasks: [...plan.tasks, { id: crypto.randomUUID(), title: newTask.trim(), assignee: null, deadline: null, priority: "medium", notes: null, completed: false }] });
    setNewTask("");
  };

  const done = plan?.tasks.filter((t) => t.completed).length ?? 0;
  const total = plan?.tasks.length ?? 0;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const canSubmit = (text.trim().length > 0 || images.length > 0) && !mutation.isPending;

  async function copyPlan() {
    if (!plan) return;
    try { await navigator.clipboard.writeText(planToMarkdown(plan)); toast.success("Action plan copied"); }
    catch { toast.error("Couldn't copy — your browser blocked clipboard access."); }
  }
  function downloadPlan() {
    if (!plan) return;
    const blob = new Blob([planToMarkdown(plan)], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `onetap-action-plan-${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-hero" />
      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <span className="hidden items-center gap-1.5 rounded-full border bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur sm:inline-flex">
          <Languages className="size-3.5" /> English · Bahasa Melayu · Mixed
        </span>
      </header>

      <main className="relative mx-auto max-w-6xl px-5 pb-24">
        <section className="animate-rise mx-auto max-w-3xl pt-8 pb-10 text-center sm:pt-14">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
            <Sparkles className="size-3.5" /> AI action planner
          </span>
          <h1 className="mt-5 font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">
            Turn chaos <em className="bg-gradient-primary bg-clip-text text-transparent">into action.</em>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
            Paste a messy group chat or meeting notes. OneTap pulls out the tasks, owners, deadlines and decisions — and flags what's still unclear.
          </p>
        </section>

        <section className="animate-rise mx-auto max-w-3xl rounded-3xl border bg-card p-4 shadow-elegant sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <label htmlFor="input" className="text-sm font-semibold">Your conversation or notes</label>
            <Button variant="ghost" size="sm" onClick={() => setText(SAMPLE_CONVERSATION)}>
              <Wand2 /> Try a sample
            </Button>
          </div>
          <Textarea
            id="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"[9:02 AM] Aisyah: submission due Friday ok!\n[9:03 AM] Daniel: I'll settle the slides…"}
            className="min-h-56 resize-y rounded-2xl bg-background/60 font-mono text-sm leading-relaxed"
            maxLength={30000}
          />
          {images.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {images.map((src, i) => (
                <div key={i} className="relative">
                  <img src={src} alt={`Screenshot ${i + 1}`} className="size-20 rounded-xl border object-cover" />
                  <button
                    aria-label={`Remove screenshot ${i + 1}`}
                    onClick={() => setImages(images.filter((_, j) => j !== i))}
                    className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-foreground text-background shadow-soft"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { void addFiles(e.target.files); e.target.value = ""; }} />
              <Button variant="outline" size="sm" disabled={images.length >= MAX_IMAGES} onClick={() => fileRef.current?.click()}>
                <ImagePlus /> Add screenshots
              </Button>
              <span className="text-xs text-muted-foreground">{text.length.toLocaleString()} / 30,000</span>
            </div>
            <Button size="lg" disabled={!canSubmit} onClick={() => mutation.mutate()} className="rounded-xl bg-gradient-primary shadow-soft transition-transform hover:scale-[1.02]">
              {mutation.isPending ? <><Loader2 className="animate-spin" /> Analysing…</> : <><Sparkles /> Generate action plan</>}
            </Button>
          </div>
        </section>

        {mutation.isPending && (
          <div className="mx-auto mt-10 grid max-w-6xl gap-3">
            {[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />)}
          </div>
        )}

        {plan && !mutation.isPending && (
          <section ref={resultsRef} className="mt-14 scroll-mt-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-widest text-primary-glow">Your action plan · {plan.language}</p>
                <h2 className="mt-1 font-display text-4xl tracking-tight">What happens next</h2>
                <p className="mt-2 max-w-2xl text-muted-foreground">{plan.summary}</p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={copyPlan}><ClipboardCopy /> Copy</Button>
                <Button variant="outline" size="sm" onClick={downloadPlan}><Download /> Download</Button>
                <Button variant="ghost" size="sm" onClick={() => setPlan(null)}><RotateCcw /> Clear</Button>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border bg-card p-5 shadow-soft">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">Progress</span>
                <span className="text-muted-foreground">{done} of {total} done · {pct}%</span>
              </div>
              <Progress value={pct} className="mt-3 h-2.5" aria-label="Task completion" />
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground">Tasks ({total})</h3>
                {plan.tasks.length === 0 && (
                  <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">No tasks yet.</p>
                )}
                {plan.tasks.map((t) => (
                  <TaskCard key={t.id} task={t} onChange={updateTask} onDelete={() => deleteTask(t.id)} />
                ))}
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); addTask(); }}>
                  <input
                    aria-label="New task"
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                    placeholder="Add a task…"
                    className="h-11 min-w-0 flex-1 rounded-xl border border-input bg-card px-4 text-sm outline-hidden focus:ring-2 focus:ring-ring"
                  />
                  <Button type="submit" variant="secondary" className="h-11 rounded-xl" disabled={!newTask.trim()}><Plus /> Add</Button>
                </form>
              </div>

              <aside className="space-y-4">
                <div className="rounded-2xl border bg-card p-5 shadow-soft">
                  <h3 className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-4 text-success" /> Key decisions</h3>
                  {plan.decisions.length ? (
                    <ul className="mt-3 space-y-2 text-sm">{plan.decisions.map((d, i) => <li key={i} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-success" />{d}</li>)}</ul>
                  ) : <p className="mt-3 text-sm text-muted-foreground">No clear decisions found.</p>}
                </div>
                <div className="rounded-2xl border border-warning/40 bg-warning/5 p-5">
                  <h3 className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4 text-warning" /> Missing or unclear</h3>
                  {plan.missingInfo.length ? (
                    <ul className="mt-3 space-y-2 text-sm">{plan.missingInfo.map((d, i) => <li key={i} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-warning" />{d}</li>)}</ul>
                  ) : <p className="mt-3 text-sm text-muted-foreground">Everything looks clear.</p>}
                </div>
              </aside>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        OneTap · Turn chaos into action · Your plan is saved only in this browser.
      </footer>
    </div>
  );
}
