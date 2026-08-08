import Image from "next/image";
import logo from "@/app/logo/Logo DevEz.png";

export function BrandLogo({ document = false }: { document?: boolean }) {
  return (
    <span className={`brand-logo${document ? " brand-logo-document" : ""}`}>
      <Image src={logo} alt="DevEz" priority={!document} sizes={document ? "112px" : "(max-width: 520px) 122px, 148px"} />
    </span>
  );
}
