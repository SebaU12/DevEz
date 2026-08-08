import { contractAgent } from "@/lib/contract-agent";
import { createAgentUIStreamResponse, type UIMessage } from "ai";

export const maxDuration = 30;

export async function POST(request: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return Response.json(
      { error: "OPENAI_API_KEY no está configurada en el servidor." },
      { status: 503 },
    );
  }

  const body = (await request.json()) as { messages?: UIMessage[] };
  if (!Array.isArray(body.messages)) {
    return Response.json({ error: "La conversación enviada no es válida." }, { status: 400 });
  }

  return createAgentUIStreamResponse({
    agent: contractAgent,
    uiMessages: body.messages,
  });
}
