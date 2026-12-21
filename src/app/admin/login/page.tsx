import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin/auth";
import { brand } from "@/config/brand";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Acceso" };

export default async function LoginPage() {
  if (await getAdminSession()) redirect("/admin");
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Image src={brand.logoMark.src} alt="Café René" width={brand.logoMark.width} height={brand.logoMark.height} className="mx-auto h-16 w-auto" />
          <h1 className="admin-h1 mt-4">Panel de gestión</h1>
          <p className="mt-1 text-sm text-espresso-500">Acceso solo para el equipo de Café René</p>
        </div>
        <div className="admin-card">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
