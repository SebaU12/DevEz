"use client";

import { Camera, Check, CreditCard, PenLine, RotateCcw, ShieldCheck, Upload, X } from "lucide-react";
import { ChangeEvent, PointerEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";

type Step = "signature" | "face" | "identity";

export function SignatureFlow({ open, onClose, onComplete }: { open: boolean; onClose: () => void; onComplete: (signature: string) => void }) {
  const [step, setStep] = useState<Step>("signature");
  const [signature, setSignature] = useState("");
  const [face, setFace] = useState("");
  const [identity, setIdentity] = useState("");
  const [cameraFor, setCameraFor] = useState<"face" | "identity" | null>(null);
  const [cameraError, setCameraError] = useState("");
  const signatureCanvas = useRef<HTMLCanvasElement>(null);
  const captureCanvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const drawing = useRef(false);

  useEffect(() => {
    if (!open) stopCamera();
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => { window.removeEventListener("keydown", closeOnEscape); stopCamera(); };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || step !== "signature" || !signature || !signatureCanvas.current) return;
    const canvas = signatureCanvas.current;
    const context = canvas.getContext("2d");
    const savedSignature = new window.Image();
    savedSignature.onload = () => {
      context?.clearRect(0, 0, canvas.width, canvas.height);
      context?.drawImage(savedSignature, 0, 0, canvas.width, canvas.height);
    };
    savedSignature.src = signature;
  }, [open, signature, step]);

  if (!open) return null;

  function stopCamera() { stream.current?.getTracks().forEach((track) => track.stop()); stream.current = null; setCameraFor(null); }

  function changeStep(nextStep: Step) { stopCamera(); setCameraError(""); setStep(nextStep); }

  async function startCamera(target: "face" | "identity") {
    setCameraError(""); stopCamera();
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: target === "identity" ? { ideal: "environment" } : "user" }, audio: false });
      stream.current = media; setCameraFor(target);
      requestAnimationFrame(() => { if (video.current) { video.current.srcObject = media; void video.current.play(); } });
    } catch { setCameraError("No pudimos acceder a la cámara. Permite el acceso o selecciona una imagen."); }
  }

  function canvasPoint(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = event.currentTarget; const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * (canvas.width / rect.width), y: (event.clientY - rect.top) * (canvas.height / rect.height) };
  }

  function beginSignature(event: PointerEvent<HTMLCanvasElement>) {
    drawing.current = true; event.currentTarget.setPointerCapture(event.pointerId);
    const point = canvasPoint(event); const context = event.currentTarget.getContext("2d");
    context?.beginPath(); context?.moveTo(point.x, point.y);
  }

  function drawSignature(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return; const point = canvasPoint(event); const context = event.currentTarget.getContext("2d");
    if (!context) return; context.strokeStyle = "#10233f"; context.lineWidth = 2.4; context.lineCap = "round"; context.lineJoin = "round"; context.lineTo(point.x, point.y); context.stroke();
  }

  function endSignature(event: PointerEvent<HTMLCanvasElement>) { drawing.current = false; setSignature(event.currentTarget.toDataURL("image/png")); }

  function clearSignature() { const canvas = signatureCanvas.current; canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height); setSignature(""); }

  function capture(target: "face" | "identity") {
    if (!video.current || !captureCanvas.current) return; const canvas = captureCanvas.current;
    canvas.width = video.current.videoWidth; canvas.height = video.current.videoHeight;
    canvas.getContext("2d")?.drawImage(video.current, 0, 0);
    const result = canvas.toDataURL("image/jpeg", .85);
    if (target === "face") setFace(result);
    else setIdentity(result);
    stopCamera();
  }

  function upload(event: ChangeEvent<HTMLInputElement>, target: "face" | "identity") {
    const file = event.target.files?.[0]; if (!file) return; const reader = new FileReader();
    reader.onload = () => {
      if (target === "face") setFace(String(reader.result));
      else setIdentity(String(reader.result));
    };
    reader.readAsDataURL(file);
  }

  const complete = Boolean(signature && face && identity);

  return <div className="verification-overlay" role="presentation">
    <section className="verification-modal" role="dialog" aria-modal="true" aria-labelledby="verification-title">
      <header><div><span className="modal-kicker">Firma segura</span><h2 id="verification-title">Firma y verificación de identidad</h2><p>Completa los 3 pasos para aplicar tu firma al contrato.</p></div><button type="button" className="modal-close" onClick={onClose} aria-label="Cerrar verificación"><X aria-hidden="true" /></button></header>
      <nav className="verification-tabs" aria-label="Pasos de verificación">
        <Tab active={step === "signature"} done={Boolean(signature)} onClick={() => changeStep("signature")} icon={<PenLine />} label="Firma" />
        <Tab active={step === "face"} done={Boolean(face)} onClick={() => changeStep("face")} icon={<Camera />} label="Rostro" />
        <Tab active={step === "identity"} done={Boolean(identity)} onClick={() => changeStep("identity")} icon={<CreditCard />} label="DNI" />
      </nav>
      <div className="verification-content">
        {step === "signature" && <div className="signature-step"><div className="step-copy"><h3>Dibuja tu firma</h3><p>Usa el mouse, trackpad o tu dedo. Podrás revisarla antes de aplicarla.</p></div><canvas ref={signatureCanvas} width={720} height={260} aria-label="Área para dibujar la firma" onPointerDown={beginSignature} onPointerMove={drawSignature} onPointerUp={endSignature} onPointerCancel={() => { drawing.current = false; }} /><button type="button" className="quiet-action" onClick={clearSignature}><RotateCcw aria-hidden="true" /> Borrar firma</button></div>}
        {step === "face" && <CaptureStep mode="face" title="Verifica tu rostro" description="Centra el rostro dentro del óvalo y alinea los hombros con la guía inferior." value={face} active={cameraFor === "face"} video={video} error={cameraError} onStart={() => startCamera("face")} onCapture={() => capture("face")} onUpload={(event) => upload(event, "face")} />}
        {step === "identity" && <CaptureStep mode="identity" title="Verifica tu DNI" description="Encaja las 4 esquinas del DNI dentro de la guía y evita reflejos sobre los datos." value={identity} active={cameraFor === "identity"} video={video} error={cameraError} onStart={() => startCamera("identity")} onCapture={() => capture("identity")} onUpload={(event) => upload(event, "identity")} />}
      </div>
      <footer><div className="privacy-note"><ShieldCheck aria-hidden="true" /><span>Las capturas se procesan en esta sesión y no forman parte del PDF.</span></div><button type="button" className="complete-signature" disabled={!complete} onClick={() => { onComplete(signature); stopCamera(); }}><Check aria-hidden="true" /> Aplicar firma al contrato</button></footer>
      <canvas ref={captureCanvas} className="sr-only" aria-hidden="true" />
    </section>
  </div>;
}

function Tab({ active, done, onClick, icon, label }: { active: boolean; done: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return <button type="button" className={active ? "active" : ""} aria-current={active ? "step" : undefined} onClick={onClick}><span aria-hidden="true">{done ? <Check /> : icon}</span>{label}</button>;
}

function CaptureStep({ mode, title, description, value, active, video, error, onStart, onCapture, onUpload }: { mode: "face" | "identity"; title: string; description: string; value: string; active: boolean; video: React.RefObject<HTMLVideoElement | null>; error: string; onStart: () => void; onCapture: () => void; onUpload: (event: ChangeEvent<HTMLInputElement>) => void }) {
  return <div className="capture-step"><div className="step-copy"><h3>{title}</h3><p>{description}</p></div><div className={`camera-stage ${mode}-capture`}>{active ? <video ref={video} playsInline muted aria-label="Vista previa de la cámara" /> : value ? <Image src={value} alt="Captura verificada" width={720} height={405} unoptimized /> : <div className="camera-empty"><Camera aria-hidden="true" /><span>La vista previa aparecerá aquí</span></div>}{mode === "face" ? <div className="face-guide" aria-hidden="true"><span className="face-oval" /><span className="shoulder-line" /></div> : <div className="identity-guide" aria-hidden="true"><span className="corner top-left" /><span className="corner top-right" /><span className="corner bottom-right" /><span className="corner bottom-left" /><div className="dni-heading"><b>REPÚBLICA DEL PERÚ</b><i>DOCUMENTO NACIONAL DE IDENTIDAD</i></div><div className="dni-photo"><i /><b /></div><div className="dni-fields"><i /><i /><i /><i /></div><div className="dni-date">DD · MM · AAAA</div><div className="dni-security"><i /><i /><i /><i /><i /><i /></div><small>Encaja el DNI con esta silueta</small></div>}</div>{error && <p className="camera-error" role="alert">{error}</p>}<div className="capture-actions">{active ? <button type="button" onClick={onCapture}><Camera aria-hidden="true" /> Tomar foto</button> : <button type="button" onClick={onStart}><Camera aria-hidden="true" /> Abrir cámara</button>}<label><Upload aria-hidden="true" /> Seleccionar imagen<input type="file" accept="image/*" capture="environment" onChange={onUpload} /></label></div></div>;
}
