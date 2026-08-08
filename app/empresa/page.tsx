import type { Metadata } from "next";
import { CompanyDashboard } from "@/components/company-dashboard";
export const metadata: Metadata = { title: "Portal empresa" };
export default function CompanyPage() { return <CompanyDashboard />; }
