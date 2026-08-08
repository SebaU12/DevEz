import type { Metadata } from "next";
import { MilestoneDashboard } from "@/components/milestone-dashboard";
export const metadata: Metadata = { title: "Entregables del proyecto" };
export default function ProjectPage() { return <MilestoneDashboard />; }
