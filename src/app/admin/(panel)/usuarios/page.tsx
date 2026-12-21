import { requireOwner } from "@/lib/admin/auth";
import { getServiceSupabase } from "@/lib/supabase/service";
import { PageHeader } from "@/components/admin/ui";
import { CreateUserForm, RemoveUserButton } from "./forms";

export default async function UsersPage() {
  const me = await requireOwner();
  const service = getServiceSupabase();
  const [{ data: admins }, { data: users }] = await Promise.all([
    service.from("admin_users").select("user_id, role, display_name, created_at").order("created_at"),
    service.auth.admin.listUsers({ perPage: 200 }),
  ]);
  const emailById = new Map((users?.users ?? []).map((u) => [u.id, { email: u.email, lastSignIn: u.last_sign_in_at }]));
  const fmt = new Intl.DateTimeFormat("es-ES", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Madrid" });

  return (
    <>
      <PageHeader
        title="Usuarios del panel"
        description="Propietario: acceso total. Equipo: reservas, carta, promociones, textos, galería, FAQ y reseñas (no datos del negocio, configuración de reservas ni usuarios)."
      />
      <section className="admin-card overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Rol</th>
              <th>Último acceso</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(admins ?? []).map((a) => {
              const u = emailById.get(a.user_id);
              return (
                <tr key={a.user_id}>
                  <td>
                    <span className="font-semibold">{a.display_name ?? u?.email ?? a.user_id}</span>
                    {a.display_name && <span className="block text-xs text-espresso-500">{u?.email}</span>}
                  </td>
                  <td>{a.role === "owner" ? "Propietario" : "Equipo"}</td>
                  <td className="text-xs">{u?.lastSignIn ? fmt.format(new Date(u.lastSignIn)) : "Nunca"}</td>
                  <td>{a.user_id !== me.userId && <RemoveUserButton userId={a.user_id} />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      <section className="admin-card mt-6">
        <h2 className="admin-h2">Crear cuenta</h2>
        <CreateUserForm />
      </section>
    </>
  );
}
