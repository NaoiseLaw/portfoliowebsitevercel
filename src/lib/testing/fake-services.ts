// Test doubles for the two services the chat route talks to. Every outgoing
// request is answered here, so tests never reach a live API or database.

export const FAKE_STORE_URL = "https://upstash.test";

type ModelRequestBody = {
  model: string;
  max_tokens: number;
  system: Array<{ type: string; text: string; cache_control?: unknown }>;
  messages: Array<{ role: string; content: unknown }>;
  [key: string]: unknown;
};

type ModelCall = { url: string; headers: Headers; body: ModelRequestBody };

type ModelReply =
  | { kind: "message"; content?: unknown[]; stopReason?: string; usage?: Record<string, unknown> }
  | { kind: "status"; status: number }
  | { kind: "network-error" };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export const DEFAULT_USAGE = {
  input_tokens: 1000,
  output_tokens: 200,
  cache_creation_input_tokens: 0,
  cache_read_input_tokens: 1000,
};

export function createFakeServices() {
  const data = new Map<string, number>();
  const modelCalls: ModelCall[] = [];
  const state = { reply: { kind: "message" } as ModelReply, storeDown: false };

  const runCommand = ([command, key, amount]: string[]) => {
    if (command === "EXPIRE") return { result: 1 };
    if (command !== "INCRBY") return { error: `unsupported command ${command}` };
    const next = (data.get(key) ?? 0) + Number(amount);
    data.set(key, next);
    return { result: next };
  };

  const fetchStub = async (input: unknown, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    const body = JSON.parse(String(init?.body ?? "null"));

    if (url === `${FAKE_STORE_URL}/pipeline`) {
      return state.storeDown ? json({ error: "down" }, 500) : json(body.map(runCommand));
    }
    if (!new URL(url).pathname.endsWith("/v1/messages")) {
      throw new Error(`Unexpected outgoing request: ${url}`);
    }

    modelCalls.push({ url, headers: new Headers(init?.headers), body });
    const { reply } = state;
    if (reply.kind === "network-error") throw new TypeError("socket hang up");
    if (reply.kind === "status") {
      return json({ type: "error", error: { type: "x", message: "upstream secret detail" } }, reply.status);
    }
    return json({
      id: "msg_test",
      type: "message",
      role: "assistant",
      model: body.model,
      content: reply.content ?? [{ type: "text", text: "Stub answer" }],
      stop_reason: reply.stopReason ?? "end_turn",
      stop_sequence: null,
      usage: reply.usage ?? DEFAULT_USAGE,
    });
  };

  const sumKeys = (prefix: string) =>
    [...data].filter(([key]) => key.startsWith(prefix)).reduce((total, [, value]) => total + value, 0);

  return {
    fetch: fetchStub as typeof fetch,
    data,
    modelCalls,
    state,
    // Month-to-date spend in millionths of a dollar.
    spend: () => sumKeys("claude:spend:"),
  };
}
