import { Check, ChevronDown, FileCheck2, Scale, ShieldCheck } from "lucide-react";

export function ContractCard() {
  return (
    <div className="visual-shell" aria-label="Vista previa de un contrato protegido">
      <div className="orbit orbit-one" aria-hidden="true" />
      <div className="orbit orbit-two" aria-hidden="true" />

      <div className="contract-card">
        <div className="contract-topbar">
          <span className="status-pill"><span aria-hidden="true" /> Listo para firmar</span>
          <button type="button" className="more-button" aria-label="Ver opciones del contrato">•••</button>
        </div>

        <div className="document-icon"><FileCheck2 aria-hidden="true" /></div>
        <p className="eyebrow">Contrato de servicios</p>
        <h2>Desarrollo de plataforma web</h2>
        <div className="party-row">
          <div className="avatar avatar-blue">AM</div>
          <div className="party-copy"><strong>Ana Mendoza</strong><span>Frontend developer</span></div>
          <div className="connection" aria-hidden="true"><span /><span /><span /></div>
          <div className="avatar avatar-coral">RC</div>
        </div>
        <div className="contract-data">
          <div><span>Monto protegido</span><strong>S/ 4,800</strong></div>
          <div><span>Entrega</span><strong>24 días</strong></div>
        </div>
        <div className="progress-label"><span>Progreso del acuerdo</span><strong>75%</strong></div>
        <div className="progress-track"><span /></div>
        <button type="button" className="review-button">Revisar y firmar <ChevronDown aria-hidden="true" /></button>
      </div>

      <div className="floating-card payment-card">
        <span className="floating-icon"><ShieldCheck aria-hidden="true" /></span>
        <div><strong>Pago protegido</strong><span>Fondos asegurados</span></div>
        <Check className="check" aria-hidden="true" />
      </div>

      <div className="floating-card ai-card">
        <span className="floating-icon"><Scale aria-hidden="true" /></span>
        <div><strong>Asistente legal</strong><span>Revisión completada</span></div>
      </div>
    </div>
  );
}
