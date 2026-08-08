"use client";

import { ArrowRight, BadgeCheck, Box, Check, CircleDot, Clock3, LockKeyhole, WalletCards } from "lucide-react";
import { useEffect, useState } from "react";
import { initialDemoState, readDemoState, saveDemoState, type DemoState } from "@/lib/demo-state";
import { PortalHeader } from "@/components/portal-header";

const milestones = [
  { title: "Arquitectura y definición", detail: "Mapa funcional, arquitectura técnica y backlog validado.", amount: "0.35 ETH", date: "12 ago" },
  { title: "Interfaz y autenticación", detail: "Sistema visual, vistas responsivas y acceso por roles.", amount: "0.65 ETH", date: "30 ago" },
  { title: "Integraciones del producto", detail: "Agentes, contratos y simulación de custodia blockchain.", amount: "0.80 ETH", date: "18 sep" },
  { title: "QA, despliegue y entrega", detail: "Pruebas, documentación y publicación final.", amount: "0.45 ETH", date: "02 oct" },
];

export function MilestoneDashboard() {
  const [state, setState] = useState<DemoState>(initialDemoState);
  useEffect(() => setState(readDemoState()), []);
  function release() { setState(saveDemoState({ currentMilestone: Math.min(milestones.length, state.currentMilestone + 1) })); }
  return <main className="portal-page"><PortalHeader role="Empresa" /><div className="project-shell">
    <header className="project-hero"><div><span className="section-label">Proyecto activo · IZI-2026-042</span><h1>Plataforma web<br /><em>por entregables.</em></h1><p>El acuerdo ya está firmado. Cada etapa se habilita al aprobar la anterior.</p></div><div className="escrow-card"><span><WalletCards /> Fondos del proyecto</span><strong>2.25 ETH</strong><small>Custodia blockchain simulada</small></div></header>
    <section className="project-grid"><div className="milestone-list"><div className="milestone-heading"><div><span className="section-label">Ruta de entrega</span><h2>4 hitos acordados</h2></div><span>{state.currentMilestone}/4 liberados</span></div>
      {milestones.map((item, index) => { const done = index < state.currentMilestone; const current = index === state.currentMilestone; return <article className={`milestone ${done ? "done" : current ? "current" : "locked"}`} key={item.title}><div className="milestone-index">{done ? <Check /> : current ? <CircleDot /> : <LockKeyhole />}</div><div><div className="milestone-top"><span>{String(index + 1).padStart(2, "0")} · Entregable</span><strong>{item.amount}</strong></div><h3>{item.title}</h3><p>{item.detail}</p><footer><span>{done ? <><BadgeCheck /> Liberado</> : current ? <><Clock3 /> En revisión · vence {item.date}</> : <>Disponible al completar el hito anterior</>}</span>{current && <button onClick={release}>Aprobar y liberar <ArrowRight /></button>}</footer></div></article>; })}
    </div><aside className="chain-panel"><span className="section-label">Registro del acuerdo</span><h2>Trazabilidad clara</h2><div className="chain-visual"><span /><span /><span /></div><dl><div><dt>Red</dt><dd>Ethereum · Demo</dd></div><div><dt>Contrato</dt><dd>0x71F…9A20</dd></div><div><dt>Firmas</dt><dd>2 de 2 verificadas</dd></div><div><dt>Estado</dt><dd className="chain-ok"><Box /> Activo</dd></div></dl><p><LockKeyhole /> Esta vista simula liberaciones y hashes. No mueve fondos reales.</p></aside></section>
  </div></main>;
}
