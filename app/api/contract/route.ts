import { openai } from "@ai-sdk/openai";
import { convertToModelMessages, generateText, Output, type UIMessage } from "ai";
import { z } from "zod";

export const maxDuration = 30;

const contractSchema = z.object({
  title: z.string(),
  contractText: z.string(),
  service: z.string(),
  provider: z.string(),
  client: z.string(),
  amount: z.string(),
  deliveryDate: z.string(),
  projectType: z.string(),
  technology: z.string(),
  scope: z.string(),
  deliverables: z.string(),
  estimatedTime: z.string(),
  milestones: z.string(),
  revisions: z.string(),
  maintenance: z.string(),
  progress: z.number().min(0).max(100),
});

export async function POST(request: Request) {
  if (!process.env.OPENAI_API_KEY) return Response.json({ error: "OPENAI_API_KEY no configurada." }, { status: 503 });
  const body = await request.json() as { messages?: UIMessage[] };
  if (!Array.isArray(body.messages)) return Response.json({ error: "Conversación inválida." }, { status: 400 });

  const { output } = await generateText({
    model: openai("gpt-5.6-sol"),
    output: Output.object({ schema: contractSchema }),
    system: `Extrae la información confirmada de la conversación de un desarrollador freelance y actualiza su borrador contractual.
No inventes datos: usa "Por definir" y campos entre corchetes donde falten datos.
Separa hechos confirmados de supuestos y recomendaciones. Una estimación debe expresarse como rango y mencionar sus dependencias; nunca la conviertas en fecha garantizada sin confirmación.
Calcula progress según campos críticos confirmados, no según cantidad de mensajes.
Redacta un contrato peruano profesional que incluya: partes; antecedentes; objeto; alcance funcional y técnico; entregables; exclusiones y responsabilidades; metodología e hitos; estimación y plazo; criterios de aceptación; control de cambios y revisiones; precio, impuestos y pagos; gastos de terceros; propiedad intelectual y componentes preexistentes/open source; confidencialidad y datos personales; garantía, soporte y mantenimiento; suspensión y resolución; limitación de responsabilidad; ley aplicable, controversias y firmas.
El documento debe proteger a ambas partes, usar lenguaje claro y mantener visibles los campos pendientes.`,
    messages: await convertToModelMessages(body.messages),
  });
  return Response.json(output);
}
