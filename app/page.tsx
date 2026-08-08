import { ArrowRight, Check, CircleDot, Code2, LockKeyhole } from "lucide-react";
import { ContractCard } from "@/components/contract-card";
import { MobileMenu } from "@/components/mobile-menu";
import { BrandLogo } from "@/components/brand-logo";

const navLinks = [
  ["Cómo funciona", "#como-funciona"],
  ["Soluciones", "#soluciones"],
  ["Seguridad", "#seguridad"],
];

export default function Home() {
  return (
    <main id="main-content">
      <a className="skip-link" href="#hero-title">Saltar al contenido principal</a>
      <header className="site-header">
        <a className="brand" href="#main-content" aria-label="DevEz, inicio">
          <BrandLogo />
        </a>
        <nav className="desktop-nav" aria-label="Navegación principal">
          {navLinks.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
        </nav>
        <div className="header-actions">
          <a className="login-link" href="/login">Ingresar</a>
          <a className="header-cta" href="#empezar">Crear contrato <ArrowRight aria-hidden="true" /></a>
        </div>
        <MobileMenu />
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="announcement"><Code2 aria-hidden="true" /> Creado para developers freelance</div>
          <h1 id="hero-title">Del brief al contrato.<br /><em>Sin vacíos.</em></h1>
          <p className="hero-description">Define alcance, estima tiempos y convierte los requerimientos de tu cliente en un contrato profesional. Protege tus entregas, tus pagos y tu código antes de comenzar.</p>
          <div className="hero-actions" id="empezar">
            <a className="primary-cta" href="/crear">Definir mi proyecto <ArrowRight aria-hidden="true" /></a>
            <a className="secondary-cta" href="#como-funciona"><span className="play-icon" aria-hidden="true">▶</span> Ver cómo funciona</a>
          </div>
          <div className="trust-row" aria-label="Beneficios incluidos">
            <span><Check aria-hidden="true" /> Alcance definido</span>
            <span><Check aria-hidden="true" /> Tiempo estimado</span>
            <span><Check aria-hidden="true" /> Contrato editable</span>
          </div>
        </div>
        <ContractCard />
      </section>

      <section className="proof-strip" id="como-funciona" aria-label="Confianza de la plataforma">
        <div className="proof-intro"><CircleDot aria-hidden="true" /><span>Todo lo necesario antes<br />de escribir la primera línea</span></div>
        <div className="proof-stat"><strong>01</strong><span>Brief convertido en alcance</span></div>
        <div className="proof-stat"><strong>02</strong><span>Estimación por hitos</span></div>
        <div className="proof-stat"><strong>03</strong><span>Contrato listo para revisar</span></div>
        <div className="proof-security" id="seguridad"><LockKeyhole aria-hidden="true" /><span><strong>Seguridad primero</strong>Protección de nivel bancario</span></div>
      </section>

      <section className="sr-only" id="soluciones" aria-label="Soluciones para contratos y pagos" />
    </main>
  );
}
