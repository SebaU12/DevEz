import Link from "next/link";
import { LogOut } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

export function PortalHeader({ role }: { role: "Freelancer" | "Empresa" }) {
  return <header className="portal-header">
    <Link className="brand" href="/" aria-label="DevEz, inicio"><BrandLogo /></Link>
    <span className="role-badge">Portal {role}</span>
    <Link className="portal-exit" href="/"><LogOut aria-hidden="true" /> Salir</Link>
  </header>;
}
