import { requireAdmin } from "@/lib/admin/auth";
import { PageHeader } from "@/components/admin/ui";
import { PasswordForm } from "./PasswordForm";

export default async function AccountPage() {
  const session = await requireAdmin();
  return (
    <>
      <PageHeader title="Mi cuenta" description={`${session.email ?? ""} · ${session.role === "owner" ? "Propietario" : "Equipo"}`} />
      <section className="admin-card max-w-lg">
        <h2 className="admin-h2">Cambiar contraseña</h2>
        <PasswordForm />
      </section>
    </>
  );
}
