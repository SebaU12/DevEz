import type { Metadata } from "next";
import { ContractChat } from "@/components/contract-chat";

export const metadata: Metadata = {
  title: "Definir proyecto y crear contrato",
  description: "Convierte los requerimientos de un proyecto de software en alcance, estimación y contrato profesional.",
};

export default function CreateContractPage() {
  return <ContractChat />;
}
