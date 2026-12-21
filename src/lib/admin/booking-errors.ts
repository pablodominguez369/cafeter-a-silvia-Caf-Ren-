/** Spanish messages for booking engine error codes shown in the admin panel. */
export const adminBookingError: Record<string, string> = {
  booking_disabled: "Las reservas están desactivadas o sin configurar (duración/turnos).",
  invalid_party_size: "Número de personas fuera de los límites configurados.",
  too_soon: "La hora ya ha pasado o no respeta la antelación mínima.",
  too_far: "La fecha supera la antelación máxima.",
  closed: "Ese día está cerrado (sin turno o marcado como cerrado).",
  outside_hours: "La hora no coincide con ningún turno/franja configurada.",
  blocked: "Esa franja está bloqueada.",
  full: "No hay capacidad suficiente. Marca «Ignorar capacidad» si quieres forzarla.",
  duplicate: "El cliente ya tiene otra reserva activa que se solapa con esa hora.",
  not_found: "Reserva no encontrada.",
  invalid_transition: "Ese cambio de estado no está permitido.",
  validation: "Revisa los datos del formulario.",
  generic: "Error inesperado. Inténtalo de nuevo.",
};

export function adminErrorMessage(code: string | undefined | null) {
  return adminBookingError[code ?? "generic"] ?? adminBookingError.generic;
}
