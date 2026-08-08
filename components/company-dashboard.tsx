"use client";

import { BadgeCheck, Clock3, FileSignature, FileText, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SignatureFlow } from "@/components/signature-flow";
import { initialDemoState, readDemoState, saveDemoState, type DemoState } from "@/lib/demo-state";
import { PortalHeader } from "@/components/portal-header";

export function CompanyDashboard() {
  const [state, setState] = useState<DemoState>(initialDemoState);
  const [signing, setSigning] = useState(false);
  useEffect(() => setState(readDemoState()), []);
  const pending = state.contractStatus !== "active";
  return <main className="portal-page"><PortalHeader role="Empresa" />
    <div className="portal-layout">
      <aside className="portal-sidebar"><span className="section-label">Espacio de trabajo</span><nav><a className="active" href="#contratos"><FileText /> Contratos <b>1</b></a><a href="#seguridad"><ShieldCheck /> Verificaciones</a></nav><div><small>Cuenta empresa</small><strong>Acme Digital S.A.C.</strong><span>legal@acme.pe</span></div></aside>
      <section className="portal-content" id="contratos"><div className="portal-title"><div><span className="section-label">Contratos recibidos</span><h1>Acuerdos que esperan<br /><em>tu decisión.</em></h1></div><p>Revisa el alcance, verifica las condiciones y firma cuando todo esté claro.</p></div>
        <article className="received-contract"><div className="contract-status-icon"><FileSignature /></div><div className="received-main"><span className={`status-tag ${pending ? "pending" : "signed"}`}>{pending ? <><Clock3 /> Pendiente de firma</> : <><BadgeCheck /> Firmado por ambas partes</>}</span><h2>Desarrollo de plataforma web</h2><p>Contrato de prestación de servicios · IZI-2026-042</p><dl><div><dt>Prestador</dt><dd>Alex Rivera</dd></div><div><dt>Valor</dt><dd>2.25 ETH</dd></div><div><dt>Duración</dt><dd>10 semanas</dd></div><div><dt>Recibido</dt><dd>Hoy, 10:42</dd></div></dl></div><div className="received-actions">{pending ? <><button onClick={() => setSigning(true)}>Revisar y firmar</button><span>El freelancer ya verificó su identidad.</span></> : <><Link href="/empresa/proyectos/plataforma-web">Abrir proyecto</Link><span>Contrato activo · 4 entregables</span></>}</div></article>
        <section className="portal-note" id="seguridad"><ShieldCheck /><div><strong>Verificación en tres pasos</strong><p>La firma manuscrita, el rostro y el documento de identidad forman parte de esta demostración visual.</p></div></section>
      </section>
    </div>
    <SignatureFlow open={signing} onClose={() => setSigning(false)} onComplete={() => { setSigning(false); setState(saveDemoState({ companySigned: true, contractStatus: "active" })); }} />
  </main>;
}
