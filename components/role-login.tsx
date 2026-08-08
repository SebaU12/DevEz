"use client";

import { ArrowRight, Building2, Code2, LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";

type Role = "freelancer" | "empresa";

const demoCredentials = {
  freelancer: { email: "freelancer@izicontract.pe", password: "IziFreelancer2026!" },
  empresa: { email: "empresa@izicontract.pe", password: "IziEmpresa2026!" },
} as const;

export function RoleLogin() {
  const [role, setRole] = useState<Role>("freelancer");
  const [email, setEmail] = useState<string>(demoCredentials.freelancer.email);
  const [password, setPassword] = useState<string>(demoCredentials.freelancer.password);
  const [error, setError] = useState("");
  const router = useRouter();

  function chooseRole(nextRole: Role) {
    setRole(nextRole);
    setEmail(demoCredentials[nextRole].email);
    setPassword(demoCredentials[nextRole].password);
    setError("");
  }

  function enter(event: FormEvent) {
    event.preventDefault();
    const expected = demoCredentials[role];
    if (email.trim().toLowerCase() !== expected.email || password !== expected.password) {
      setError(`Las credenciales no corresponden al perfil ${role === "empresa" ? "Empresa" : "Freelancer"}.`);
      return;
    }
    localStorage.setItem("izicontract-role", role);
    localStorage.setItem("izicontract-session", JSON.stringify({ role, email: expected.email, signedInAt: new Date().toISOString() }));
    router.push(role === "empresa" ? "/empresa" : "/freelancer");
  }
  return <main className="auth-page">
    <Link className="auth-brand brand" href="/" aria-label="DevEz, inicio"><BrandLogo /></Link>
    <section className="auth-shell" aria-labelledby="access-title">
      <div className="auth-intro"><span className="auth-kicker">Acceso seguro</span><h1 id="access-title">Tu trabajo,<br /><em>bien respaldado.</em></h1><p>Gestiona acuerdos, firmas y entregables desde un espacio diseñado para relaciones profesionales claras.</p><div className="auth-security"><LockKeyhole aria-hidden="true" /> Experiencia demostrativa · sin transacciones reales</div></div>
      <form className="auth-panel" onSubmit={enter}>
        <div><span className="section-label">Elige cómo ingresar</span><h2>¿Qué perfil vas a usar?</h2></div>
        <div className="role-grid" role="radiogroup" aria-label="Tipo de cuenta">
          <button type="button" role="radio" aria-checked={role === "freelancer"} className={role === "freelancer" ? "selected" : ""} onClick={() => chooseRole("freelancer")}><Code2 aria-hidden="true" /><strong>Freelancer</strong><span>Creo contratos y gestiono mis proyectos.</span></button>
          <button type="button" role="radio" aria-checked={role === "empresa"} className={role === "empresa" ? "selected" : ""} onClick={() => chooseRole("empresa")}><Building2 aria-hidden="true" /><strong>Empresa</strong><span>Reviso, firmo y apruebo entregables.</span></button>
        </div>
        <div className="demo-credentials" aria-label="Credenciales de demostración"><span>Credenciales de {role === "empresa" ? "empresa" : "freelancer"}</span><code>{demoCredentials[role].email}</code><code>{demoCredentials[role].password}</code></div>
        <label>Correo electrónico<input type="email" autoComplete="username" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} aria-invalid={Boolean(error)} required /></label>
        <label>Contraseña<input type="password" autoComplete="current-password" value={password} onChange={(event) => { setPassword(event.target.value); setError(""); }} aria-invalid={Boolean(error)} minLength={6} required /></label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit">Entrar como {role === "empresa" ? "empresa" : "freelancer"}<ArrowRight aria-hidden="true" /></button>
        <p className="demo-hint">Las credenciales aparecen cargadas automáticamente para facilitar la demostración.</p>
      </form>
    </section>
  </main>;
}
