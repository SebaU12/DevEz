import type { Metadata } from "next";
import { FreelancerDashboard } from "@/components/freelancer-dashboard";
export const metadata: Metadata = { title: "Portal freelancer" };
export default function FreelancerPage() { return <FreelancerDashboard />; }
