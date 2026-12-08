import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";

export interface RawTask {
  title: string;
  assignee: string | null;
  deadline: string | null;
  priority: "high" | "medium" | "low";
  notes: string | null;
}
export interface RawPlan {
  summary: string;
  language: string;
  tasks: RawTask[];
  decisions: string[];
  missingInfo: string[];
}
export type AnalysisResult = { ok: true; plan: RawPlan } | { ok: false; error: string };

const nullableString = { type: ["string", "null"] };

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "language", "tasks", "decisions", "missingInfo"],
  properties: {
    summary: { type: "string" },
    language: { type: "string" },
    tasks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "assignee", "deadline", "priority", "notes"],
        properties: {
          title: { type: "string" },
          assignee: nullableString,
          deadline: nullableString,
          priority: { type: "string", enum: ["high", "medium", "low"] },
          notes: nullableString,
        },
      },
    },
    decisions: { type: "array", items: { type: "string" } },
    missingInfo: { type: "array", items: { type: "string" } },
  },
};

const INSTRUCTIONS = `You are OneTap, an assistant that turns messy chats (WhatsApp, Telegram), meeting notes and screenshots into a clear action plan.
The input may be in English, Malay (Bahasa Melayu), or mixed Manglish/rojak. Understand all of them. Write your output in clear English, but keep people's names exactly as written.
Rules:
- Extract every concrete action item as a task with a short imperative title.
- assignee: ONLY a person explicitly named as owner or who volunteered ("I'll do it", "boleh, saya buat"). Otherwise null. Never guess.
- deadline: ONLY if a date/time/day is stated in the source for that task, quoted as stated (e.g. "Wednesday", "Friday 5pm"). Otherwise null. Never invent or estimate.
- priority: high if urgent or blocking others, low if nice-to-have, else medium.
- notes: brief helpful context from the source, or null.
- decisions: things the group explicitly agreed or confirmed.
- missingInfo: tasks with no owner, vague timing, open questions, and unresolved points. Be specific.
- summary: 1-2 sentences.
- language: detected language(s), e.g. "English", "Malay", "Mixed English & Malay".
If the input contains no actionable content, return empty arrays and say so in the summary.`;

export async function runAnalysis(text: string, images: string[]): Promise<AnalysisResult> {
  const content: Array<
    { type: "input_text"; text: string } | { type: "input_image"; image_url: string; detail: "auto" }
  > = [{ type: "input_text", text: text.trim() ? `Conversation / notes:\n\n${text}` : "Analyse the attached screenshot(s)." }];
  for (const url of images) content.push({ type: "input_image", image_url: url, detail: "auto" });

  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: INSTRUCTIONS,
      input: [{ role: "user", content }],
      text: { format: { type: "json_schema", name: "action_plan", schema, strict: true } },
    });
    let out = "";
    for await (const ev of stream) {
      if (ev.type === "response.output_text.delta") out += ev.delta;
    }
    if (!out.trim()) return { ok: false, error: "The AI returned an empty result. Please try again." };
    return { ok: true, plan: JSON.parse(out) as RawPlan };
  } catch (err) {
    console.error("analysis failed", err);
    if (err instanceof GatewayError) {
      if (err.httpStatus === 429) return { ok: false, error: "Too many requests right now. Please wait a moment and try again." };
      if (err.httpStatus === 402) return { ok: false, error: "AI credits have run out for this app. Please try again later." };
    }
    if (err instanceof SyntaxError) return { ok: false, error: "The AI response couldn't be read. Please try again." };
    return { ok: false, error: "Something went wrong while analysing. Please try again." };
  }
}
