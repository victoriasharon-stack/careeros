import { google } from "@ai-sdk/google";
import { generateText } from "ai";

export async function GET() {
  try {
    const { text } = await generateText({
      model: google("gemini-3.5-flash-lite"),
      prompt: "Reply with one short sentence confirming you are working.",
    });
    return Response.json({ ok: true, text });
  } catch (e) {
    return Response.json(
      { ok: false, error: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}