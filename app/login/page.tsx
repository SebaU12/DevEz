import type { Metadata } from "next";
import { RoleLogin } from "@/components/role-login";

export const metadata: Metadata = { title: "Ingresar" };
export default function LoginPage() { return <RoleLogin />; }
