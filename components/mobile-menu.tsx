"use client";

import { Menu, X } from "lucide-react";
import { useState } from "react";

const links = [
  ["Cómo funciona", "#como-funciona"],
  ["Soluciones", "#soluciones"],
  ["Seguridad", "#seguridad"],
];

export function MobileMenu() {
  const [open, setOpen] = useState(false);

  return (
    <div className="mobile-menu">
      <button
        className="menu-trigger"
        type="button"
        aria-label={open ? "Cerrar menú" : "Abrir menú"}
        aria-expanded={open}
        aria-controls="mobile-navigation"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>
      {open && (
        <nav id="mobile-navigation" className="mobile-navigation" aria-label="Navegación móvil">
          {links.map(([label, href]) => (
            <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>
          ))}
          <a className="mobile-login" href="/login" onClick={() => setOpen(false)}>Ingresar</a>
        </nav>
      )}
    </div>
  );
}
