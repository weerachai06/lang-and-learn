// One-shot text generation. Voice goes through VoiceProvider instead.

const TRANSLATION = {
  type: "object",
  properties: {
    lines: {
      type: "array",
      items: {
        type: "object",
        properties: { i: { type: "integer" }, ko: { type: "string" }, th: { type: "string" }, unsure: { type: "boolean" } },
        required: ["i", "ko", "th", "unsure"],
      },
    },
  },
  required: ["lines"],
};

export class ModelError extends Error {
  constructor(
    message: string,
    readonly busy = false,
  ) {
    super(message);
  }
}

type Content = { type?: string; text?: string };
type Interaction = { status?: string; output_text?: string; outputs?: Content[]; steps?: { type?: string; content?: Content[] }[] };

/** The model's text, wherever this version of the API puts it. */
export function replyText(reply: Interaction): string {
  if (reply.output_text) return reply.output_text;
  const parts = reply.steps?.filter((step) => step.type === "model_output").flatMap((step) => step.content ?? []) ?? reply.outputs ?? [];
  return parts.map((part) => (part.type === "text" ? (part.text ?? "") : "")).join("");
}

export async function translate(apiKey: string, model: string, prompt: string): Promise<unknown> {
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": apiKey, "api-revision": "2026-05-20" },
    // Not kept on Google's side for later turns: there are none.
    body: JSON.stringify({ model, input: prompt, store: false, generation_config: { thinking_level: "low" }, response_format: { type: "text", mime_type: "application/json", schema: TRANSLATION } }),
    signal: AbortSignal.timeout(180_000),
  });
  if (!response.ok) throw new ModelError(`text model ${response.status}: ${(await response.text()).slice(0, 300)}`, response.status === 429 || response.status === 503);
  const reply = (await response.json()) as Interaction;
  const text = replyText(reply);
  try {
    return JSON.parse(text);
  } catch {
    // A reply cut short does not parse. Keys only in the log: the content is the learner's.
    throw new ModelError(`text model reply unreadable: status=${reply.status} keys=${Object.keys(reply).join(",")} length=${text.length}`);
  }
}
