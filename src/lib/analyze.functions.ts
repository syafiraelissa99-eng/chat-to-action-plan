import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { runAnalysis } from "./analyze.server";

const inputSchema = z.object({
  text: z.string().max(30000),
  images: z.array(z.string().startsWith("data:image/").max(8_000_000)).max(4),
});

export const analyzeConversation = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => {
    const parsed = inputSchema.parse(d);
    if (!parsed.text.trim() && parsed.images.length === 0) {
      throw new Error("Please paste some text or add a screenshot.");
    }
    return parsed;
  })
  .handler(async ({ data }) => runAnalysis(data.text, data.images));
