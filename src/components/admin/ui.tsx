import { cn } from "@/lib/cn";
import type { ReservationStatus } from "@/lib/types";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="admin-h1">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-espresso-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Notice({ tone = "info", children, className }: { tone?: "info" | "warning" | "danger"; children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-xl border px-4 py-3 text-sm",
        tone === "info" && "border-olive-300 bg-olive-50 text-olive-900",
        tone === "warning" && "border-warning-600/40 bg-warning-600/5 text-warning-600",
        tone === "danger" && "border-danger-600/40 bg-danger-600/5 text-danger-600",
        className,
      )}
    >
      {children}
    </div>
  );
}

export const statusLabel: Record<ReservationStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmada",
  rejected: "Rechazada",
  cancelled: "Cancelada",
};

export function StatusBadge({ status }: { status: ReservationStatus }) {
  return (
    <span
      className={cn(
        "admin-badge",
        status === "pending" && "bg-warning-600/15 text-warning-600",
        status === "confirmed" && "bg-success-600/15 text-success-600",
        status === "rejected" && "bg-danger-600/15 text-danger-600",
        status === "cancelled" && "bg-espresso-500/15 text-espresso-700",
      )}
    >
      {statusLabel[status]}
    </span>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed border-beige-400 px-4 py-8 text-center text-sm text-espresso-500">{children}</p>;
}

export const weekdayNames = ["", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
