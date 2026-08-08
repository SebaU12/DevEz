"use client";

import { useChat } from "@ai-sdk/react";
import {
  ArrowLeft, ArrowUp, BadgeCheck, Check, Download, FileText, LockKeyhole,
  Paperclip, PencilLine, Scale, Send, Signature,
} from "lucide-react";
import Link from "next/link";
import { SignatureFlow } from "@/components/signature-flow";
import { BrandLogo } from "@/components/brand-logo";
import Image from "next/image";
import { saveDemoState } from "@/lib/demo-state";
import {
  type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent,
  useEffect, useMemo, useRef, useState,
} from "react";

type ContractDraft = {
  title: string;
  contractText: string;
  service: string;
  provider: string;
  client: string;
  amount: string;
  deliveryDate: string;
  projectType: string;
  technology: string;
  scope: string;
  deliverables: string;
  estimatedTime: string;
  milestones: string;
  revisions: string;
  maintenance: string;
  progress: number;
};

const INITIAL_CHAT_WIDTH = 490;
const INITIAL_DETAILS_WIDTH = 360;

const emptyDraft: ContractDraft = {
  title: "Contrato de prestación de servicios",
  contractText: "CONTRATO DE PRESTACIÓN DE SERVICIOS\n\nBORRADOR EN PREPARACIÓN\n\nEste documento se completará automáticamente conforme proporciones la información necesaria en la conversación.\n\nPARTES\n\nPrestador: Por definir.\nCliente: Por definir.\n\nOBJETO DEL CONTRATO\n\nEl servicio, alcance, plazo, contraprestación y demás condiciones aparecerán aquí durante la conversación.",
  service: "Por definir", provider: "Por definir", client: "Por definir",
  amount: "Por definir", deliveryDate: "Por definir", progress: 0,
  projectType: "Por definir", technology: "Por definir", scope: "Por definir",
  deliverables: "Por definir", estimatedTime: "Por definir", milestones: "Por definir",
  revisions: "Por definir", maintenance: "Por definir",
};

export function ContractChat() {
  const [value, setValue] = useState("");
  const [chatWidth, setChatWidth] = useState(INITIAL_CHAT_WIDTH);
  const [detailsWidth, setDetailsWidth] = useState(INITIAL_DETAILS_WIDTH);
  const [dragging, setDragging] = useState<"chat" | "details" | null>(null);
  const [draft, setDraft] = useState<ContractDraft>(emptyDraft);
  const [documentText, setDocumentText] = useState(emptyDraft.contractText);
  const [hasManualChanges, setHasManualChanges] = useState(false);
  const manualChangesRef = useRef(false);
  const [draftStatus, setDraftStatus] = useState<"idle" | "syncing" | "saved" | "error">("idle");
  const [signatureImage, setSignatureImage] = useState("");
  const [signatureOpen, setSignatureOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const { messages, sendMessage, status, error } = useChat();
  const isResponding = status === "submitted" || status === "streaming";
  const hasUserMessages = messages.some((message) => message.role === "user");

  const serializedMessages = useMemo(() => JSON.stringify(messages), [messages]);

  useEffect(() => {
    if (!hasUserMessages || status !== "ready") return;
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setDraftStatus("syncing");
      try {
        const response = await fetch("/api/contract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: JSON.parse(serializedMessages) }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("No se pudo actualizar el contrato");
        const nextDraft = await response.json() as ContractDraft;
        setDraft(nextDraft);
        if (!manualChangesRef.current) setDocumentText(nextDraft.contractText);
        setDraftStatus("saved");
      } catch (requestError) {
        if ((requestError as Error).name !== "AbortError") setDraftStatus("error");
      }
    }, 450);
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [hasUserMessages, serializedMessages, status]);

  useEffect(() => {
    if (!hasManualChanges) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [hasManualChanges]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanValue = value.trim();
    if (!cleanValue || isResponding) return;
    sendMessage({ text: cleanValue });
    setValue("");
  }

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (!value.trim() || isResponding) return;
    event.currentTarget.form?.requestSubmit();
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (dragging === "chat") setChatWidth(Math.min(500, Math.max(300, event.clientX)));
    if (dragging === "details") setDetailsWidth(Math.min(420, Math.max(260, window.innerWidth - event.clientX)));
  }

  function handleSplitterKey(event: KeyboardEvent<HTMLDivElement>, pane: "chat" | "details") {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 16 : -16;
    if (pane === "chat") setChatWidth((width) => Math.min(500, Math.max(300, width + direction)));
    else setDetailsWidth((width) => Math.min(420, Math.max(260, width - direction)));
  }

  async function downloadPdf() {
    const { jsPDF } = await import("jspdf");
    const pdf = new jsPDF({ unit: "mm", format: "a4" });
    pdf.setFont("times", "normal");
    pdf.setFontSize(11);
    const lines = pdf.splitTextToSize(documentText, 170);
    let page = 20;
    for (const line of lines) {
      if (page > 280) { pdf.addPage(); page = 20; }
      pdf.text(line, 20, page); page += 6;
    }
    if (signatureImage) {
      if (page > 245) { pdf.addPage(); page = 20; }
      pdf.setFont("times", "bold"); pdf.text("FIRMA DEL PRESTADOR", 20, page + 8);
      pdf.addImage(signatureImage, "PNG", 20, page + 12, 55, 20);
    }
    pdf.save("contrato-izicontract.pdf");
    manualChangesRef.current = false;
    setHasManualChanges(false);
  }

  const workspaceStyle = {
    "--chat-width": `${chatWidth}px`, "--details-width": `${detailsWidth}px`,
  } as CSSProperties;

  return (
    <main className="chat-app">
      <a className="skip-link" href="#conversation">Saltar a la conversación</a>
      <header className="chat-header">
        <Link className="chat-brand" href="/" aria-label="Volver al inicio de DevEz"><BrandLogo /></Link>
        <div className="chat-header-status" aria-live="polite">
          <span><Check aria-hidden="true" /> {draftStatus === "syncing" ? "Actualizando contrato…" : draftStatus === "error" ? "Revisa la conexión" : "Borrador guardado"}</span>
          <span className="secure-label"><LockKeyhole aria-hidden="true" /> Conexión segura</span>
        </div>
        <Link className="exit-chat" href="/"><ArrowLeft aria-hidden="true" /> Salir</Link>
      </header>

      <div className={`contract-studio${dragging ? " is-resizing" : ""}`} style={workspaceStyle}>
        <section className="conversation studio-chat" id="conversation" aria-labelledby="chat-title">
          <div className="conversation-heading"><div className="izi-avatar"><Scale aria-hidden="true" /></div><div><h1 id="chat-title">Asistente contractual</h1><p><span aria-hidden="true" /> Recopilando información</p></div></div>
          <div className="message-list" role="log" aria-live="polite" aria-relevant="additions">
            <div className="message-row assistant"><div className="message-avatar" aria-hidden="true">IZ</div><div className="message-bubble">Cuéntame qué producto desarrollarás, qué problema resuelve y cuáles son sus funciones principales. Con eso comenzaré a definir el alcance y estimar el proyecto.</div></div>
            {messages.map((message) => <div className={`message-row ${message.role}`} key={message.id}>{message.role === "assistant" && <div className="message-avatar" aria-hidden="true">IZ</div>}<div className="message-bubble">{message.parts.map((part, index) => part.type === "text" ? <span key={index}>{part.text}</span> : null)}</div></div>)}
            {isResponding && <div className="assistant-thinking" role="status"><span /><span /><span /> Revisando información…</div>}
            {error && <p className="chat-error" role="alert">No pudimos responder. Verifica la conexión y vuelve a enviar tu mensaje.</p>}
          </div>
          <div className="composer-shell"><form className="composer" onSubmit={handleSubmit}><label className="sr-only" htmlFor="chat-message">Escribe tu respuesta</label><button className="attach-button" type="button" aria-label="Adjuntar documento"><Paperclip aria-hidden="true" /></button><textarea id="chat-message" name="message" rows={2} value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={handleComposerKeyDown} placeholder="Ej.: brindaré servicios de diseño web…" autoComplete="off" disabled={isResponding} /><button className="send-button" type="submit" aria-label="Enviar respuesta" disabled={!value.trim() || isResponding}><ArrowUp aria-hidden="true" /></button></form></div>
        </section>

        <Splitter pane="chat" value={chatWidth} initialValue={INITIAL_CHAT_WIDTH} min={300} max={500} dragging={dragging} setDragging={setDragging} setValue={setChatWidth} onMove={handlePointerMove} onKey={handleSplitterKey} />

        <section className="document-workspace" aria-labelledby="document-title">
          <div className="document-toolbar"><div><span>Borrador en vivo</span><strong id="document-title">{draft.title}</strong></div><div className="document-actions"><span className={`sync-state ${draftStatus}`}>{draftStatus === "syncing" ? "Sincronizando…" : "Editable"}</span><button type="button" onClick={downloadPdf}><Download aria-hidden="true" /> Descargar PDF</button></div></div>
          <div className="document-canvas">
            <div className="legal-paper"><div className="paper-meta"><BrandLogo document /><span>{signatureImage ? "FIRMADO DIGITALMENTE" : "BORRADOR · SIN FIRMAR"}</span></div><textarea aria-label="Contenido editable del contrato" value={documentText} onChange={(event) => { setDocumentText(event.target.value); manualChangesRef.current = true; setHasManualChanges(true); }} spellCheck="true" /><section className="paper-signature" aria-label="Firma del contrato">{signatureImage ? <div className="applied-signature"><Image src={signatureImage} alt="Firma manuscrita aplicada" width={220} height={80} unoptimized /><span><BadgeCheck aria-hidden="true" /><strong>Identidad verificada</strong>Firma aplicada en esta sesión</span></div> : <div><span className="signature-line" /><strong>Firma del prestador</strong><small>Completa la verificación para firmar</small></div>}<button type="button" onClick={() => setSignatureOpen(true)}><Signature aria-hidden="true" /> {signatureImage ? "Actualizar firma" : "Firmar digitalmente"}</button></section><div className="paper-footer"><span>Documento generado con la información proporcionada por las partes.</span><span>1</span></div></div>
            <div className="contract-delivery" aria-live="polite"><div><strong>{sent ? "Enviado a la empresa para firma" : signatureImage ? "Contrato listo para enviar" : "Firma el documento para continuar"}</strong><span>{sent ? "Acme Digital recibió el acuerdo. Te avisaremos cuando complete su verificación." : "Revisa el borrador y verifica tu identidad antes de compartirlo."}</span></div>{sent ? <Link href="/freelancer"><BadgeCheck aria-hidden="true" /> Ver estado</Link> : <button type="button" disabled={!signatureImage} onClick={() => { setSent(true); saveDemoState({ freelancerSigned: true, contractStatus: "company_pending" }); }}><Send aria-hidden="true" /> Enviar contrato</button>}</div>
          </div>
        </section>

        <Splitter pane="details" value={detailsWidth} initialValue={INITIAL_DETAILS_WIDTH} min={260} max={420} dragging={dragging} setDragging={setDragging} setValue={setDetailsWidth} onMove={handlePointerMove} onKey={handleSplitterKey} />

        <aside className="contract-details" aria-label="Datos almacenados del contrato">
          <div className="details-heading"><FileText aria-hidden="true" /><div><span>Expediente</span><strong>Datos almacenados</strong></div></div>
          <div className="completion"><span><b>{draft.progress}%</b> completado</span><div><i style={{ width: `${draft.progress}%` }} /></div></div>
          <dl className="stored-data">
            <Data label="Servicio" value={draft.service} />
            <Data label="Tipo de proyecto" value={draft.projectType} />
            <Data label="Stack y plataformas" value={draft.technology} />
            <Data label="Alcance funcional" value={draft.scope} />
            <Data label="Entregables" value={draft.deliverables} />
            <Data label="Tiempo estimado" value={draft.estimatedTime} />
            <Data label="Hitos" value={draft.milestones} />
            <Data label="Prestador" value={draft.provider} />
            <Data label="Cliente" value={draft.client} />
            <Data label="Monto y moneda" value={draft.amount} />
            <Data label="Fecha de entrega" value={draft.deliveryDate} />
            <Data label="Revisiones incluidas" value={draft.revisions} />
            <Data label="Soporte y mantenimiento" value={draft.maintenance} />
          </dl>
          <div className="details-note"><PencilLine aria-hidden="true" /><p><strong>Información verificable</strong><span>Pide cualquier cambio en el chat o edita el documento directamente.</span></p></div>
        </aside>
      </div>
      <SignatureFlow open={signatureOpen} onClose={() => setSignatureOpen(false)} onComplete={(signature) => { setSignatureImage(signature); setSignatureOpen(false); setSent(false); saveDemoState({ freelancerSigned: true }); }} />
    </main>
  );
}

function Data({ label, value }: { label: string; value: string }) {
  const empty = !value || value === "Por definir";
  return <div className={empty ? "is-empty" : ""}><dt>{label}</dt><dd>{empty ? "Pendiente" : value}</dd></div>;
}

type SplitterProps = {
  pane: "chat" | "details"; value: number; initialValue: number; min: number; max: number;
  dragging: "chat" | "details" | null;
  setDragging: (pane: "chat" | "details" | null) => void;
  setValue: (value: number) => void;
  onMove: (event: PointerEvent<HTMLDivElement>) => void;
  onKey: (event: KeyboardEvent<HTMLDivElement>, pane: "chat" | "details") => void;
};

function Splitter({ pane, value, initialValue, min, max, setDragging, setValue, onMove, onKey }: SplitterProps) {
  return <div className="pane-splitter" role="separator" aria-label={`Cambiar ancho del panel de ${pane === "chat" ? "conversación" : "datos"}`} aria-orientation="vertical" aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} tabIndex={0} title="Arrastra para ajustar. Doble clic para restablecer." onDoubleClick={() => setValue(initialValue)} onKeyDown={(event) => onKey(event, pane)} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); setDragging(pane); }} onPointerMove={onMove} onPointerUp={(event) => { event.currentTarget.releasePointerCapture(event.pointerId); setDragging(null); }} onPointerCancel={() => setDragging(null)}><span aria-hidden="true"><i /><i /><i /></span></div>;
}
