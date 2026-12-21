import type { Locale } from "@/i18n/routing";

export type NotificationKind = "created" | "confirmed" | "rejected" | "cancelled" | "modified" | "reminder";

type CustomerCopy = {
  subject: Record<string, string>;
  heading: Record<string, string>;
  intro: Record<string, string>;
  labels: { code: string; date: string; time: string; party: string; name: string; status: string; notes: string };
  manage: string;
  manageHint: string;
  noManage: string;
  contact: string;
  footer: string;
  status: Record<string, string>;
};

/** Customer email texts in the 4 languages (the customer's booking language). */
export const customerCopy: Record<Locale, CustomerCopy> = {
  es: {
    subject: {
      created_pending: "Hemos recibido tu solicitud de reserva · Café René",
      created_confirmed: "Reserva confirmada · Café René",
      confirmed: "Tu reserva está confirmada · Café René",
      rejected: "No podemos confirmar tu reserva · Café René",
      cancelled: "Reserva cancelada · Café René",
      modified: "Tu reserva se ha modificado · Café René",
      reminder: "Recordatorio de tu reserva · Café René",
    },
    heading: {
      created_pending: "Solicitud recibida",
      created_confirmed: "¡Reserva confirmada!",
      confirmed: "¡Reserva confirmada!",
      rejected: "Reserva no disponible",
      cancelled: "Reserva cancelada",
      modified: "Reserva modificada",
      reminder: "Te esperamos pronto",
    },
    intro: {
      created_pending: "Gracias, {name}. Hemos recibido tu solicitud. Te avisaremos por correo en cuanto la revisemos.",
      created_confirmed: "Gracias, {name}. Tu mesa está reservada. Estos son los detalles:",
      confirmed: "Hola, {name}. Hemos confirmado tu reserva. Estos son los detalles:",
      rejected: "Hola, {name}. Lo sentimos, no podemos atender tu reserva en la fecha y hora solicitadas. Puedes probar con otro horario desde nuestra web.",
      cancelled: "Hola, {name}. Tu reserva ha sido cancelada.",
      modified: "Hola, {name}. Estos son los nuevos datos de tu reserva:",
      reminder: "Hola, {name}. Te recordamos tu reserva en Café René:",
    },
    labels: { code: "Código", date: "Fecha", time: "Hora", party: "Personas", name: "Nombre", status: "Estado", notes: "Comentarios" },
    manage: "Gestionar mi reserva",
    manageHint: "Desde este enlace personal puedes consultar, modificar o cancelar tu reserva. No lo compartas.",
    noManage: "Para cualquier cambio, responde a este correo o contacta con nosotros indicando tu código de reserva.",
    contact: "¿Dudas? Responde a este correo.",
    footer: "Café René · Burgos",
    status: { pending: "Pendiente de confirmación", confirmed: "Confirmada", rejected: "No disponible", cancelled: "Cancelada" },
  },
  en: {
    subject: {
      created_pending: "We have received your booking request · Café René",
      created_confirmed: "Booking confirmed · Café René",
      confirmed: "Your booking is confirmed · Café René",
      rejected: "We cannot confirm your booking · Café René",
      cancelled: "Booking cancelled · Café René",
      modified: "Your booking has been changed · Café René",
      reminder: "Booking reminder · Café René",
    },
    heading: {
      created_pending: "Request received",
      created_confirmed: "Booking confirmed!",
      confirmed: "Booking confirmed!",
      rejected: "Booking not available",
      cancelled: "Booking cancelled",
      modified: "Booking changed",
      reminder: "See you soon",
    },
    intro: {
      created_pending: "Thank you, {name}. We have received your request and will email you as soon as we have reviewed it.",
      created_confirmed: "Thank you, {name}. Your table is booked. Here are the details:",
      confirmed: "Hello {name}, we have confirmed your booking. Here are the details:",
      rejected: "Hello {name}, we are sorry but we cannot accommodate your booking at the requested date and time. You can try another time on our website.",
      cancelled: "Hello {name}, your booking has been cancelled.",
      modified: "Hello {name}, these are the new details of your booking:",
      reminder: "Hello {name}, this is a reminder of your booking at Café René:",
    },
    labels: { code: "Code", date: "Date", time: "Time", party: "Guests", name: "Name", status: "Status", notes: "Comments" },
    manage: "Manage my booking",
    manageHint: "Use this personal link to view, change or cancel your booking. Do not share it.",
    noManage: "For any change, reply to this email or contact us with your booking code.",
    contact: "Questions? Just reply to this email.",
    footer: "Café René · Burgos, Spain",
    status: { pending: "Pending confirmation", confirmed: "Confirmed", rejected: "Not available", cancelled: "Cancelled" },
  },
  de: {
    subject: {
      created_pending: "Wir haben Ihre Reservierungsanfrage erhalten · Café René",
      created_confirmed: "Reservierung bestätigt · Café René",
      confirmed: "Ihre Reservierung ist bestätigt · Café René",
      rejected: "Wir können Ihre Reservierung nicht bestätigen · Café René",
      cancelled: "Reservierung storniert · Café René",
      modified: "Ihre Reservierung wurde geändert · Café René",
      reminder: "Erinnerung an Ihre Reservierung · Café René",
    },
    heading: {
      created_pending: "Anfrage erhalten",
      created_confirmed: "Reservierung bestätigt!",
      confirmed: "Reservierung bestätigt!",
      rejected: "Reservierung nicht möglich",
      cancelled: "Reservierung storniert",
      modified: "Reservierung geändert",
      reminder: "Bis bald",
    },
    intro: {
      created_pending: "Vielen Dank, {name}. Wir haben Ihre Anfrage erhalten und melden uns per E-Mail, sobald wir sie geprüft haben.",
      created_confirmed: "Vielen Dank, {name}. Ihr Tisch ist reserviert. Hier die Details:",
      confirmed: "Hallo {name}, wir haben Ihre Reservierung bestätigt. Hier die Details:",
      rejected: "Hallo {name}, leider können wir Ihre Reservierung zum gewünschten Termin nicht annehmen. Sie können auf unserer Website eine andere Uhrzeit wählen.",
      cancelled: "Hallo {name}, Ihre Reservierung wurde storniert.",
      modified: "Hallo {name}, hier die neuen Daten Ihrer Reservierung:",
      reminder: "Hallo {name}, wir erinnern Sie an Ihre Reservierung im Café René:",
    },
    labels: { code: "Code", date: "Datum", time: "Uhrzeit", party: "Personen", name: "Name", status: "Status", notes: "Anmerkungen" },
    manage: "Reservierung verwalten",
    manageHint: "Über diesen persönlichen Link können Sie Ihre Reservierung einsehen, ändern oder stornieren. Bitte nicht weitergeben.",
    noManage: "Für Änderungen antworten Sie bitte auf diese E-Mail und nennen Sie Ihren Reservierungscode.",
    contact: "Fragen? Antworten Sie einfach auf diese E-Mail.",
    footer: "Café René · Burgos, Spanien",
    status: { pending: "Bestätigung ausstehend", confirmed: "Bestätigt", rejected: "Nicht verfügbar", cancelled: "Storniert" },
  },
  fr: {
    subject: {
      created_pending: "Nous avons reçu votre demande de réservation · Café René",
      created_confirmed: "Réservation confirmée · Café René",
      confirmed: "Votre réservation est confirmée · Café René",
      rejected: "Nous ne pouvons pas confirmer votre réservation · Café René",
      cancelled: "Réservation annulée · Café René",
      modified: "Votre réservation a été modifiée · Café René",
      reminder: "Rappel de votre réservation · Café René",
    },
    heading: {
      created_pending: "Demande reçue",
      created_confirmed: "Réservation confirmée !",
      confirmed: "Réservation confirmée !",
      rejected: "Réservation indisponible",
      cancelled: "Réservation annulée",
      modified: "Réservation modifiée",
      reminder: "À très bientôt",
    },
    intro: {
      created_pending: "Merci, {name}. Nous avons bien reçu votre demande et vous écrirons dès que nous l'aurons examinée.",
      created_confirmed: "Merci, {name}. Votre table est réservée. Voici les détails :",
      confirmed: "Bonjour {name}, nous avons confirmé votre réservation. Voici les détails :",
      rejected: "Bonjour {name}, nous sommes désolés mais nous ne pouvons pas honorer votre réservation à la date et à l'heure demandées. Vous pouvez essayer un autre créneau sur notre site.",
      cancelled: "Bonjour {name}, votre réservation a été annulée.",
      modified: "Bonjour {name}, voici les nouvelles informations de votre réservation :",
      reminder: "Bonjour {name}, petit rappel de votre réservation au Café René :",
    },
    labels: { code: "Code", date: "Date", time: "Heure", party: "Personnes", name: "Nom", status: "Statut", notes: "Commentaires" },
    manage: "Gérer ma réservation",
    manageHint: "Ce lien personnel vous permet de consulter, modifier ou annuler votre réservation. Ne le partagez pas.",
    noManage: "Pour toute modification, répondez à cet e-mail en indiquant votre code de réservation.",
    contact: "Une question ? Répondez simplement à cet e-mail.",
    footer: "Café René · Burgos, Espagne",
    status: { pending: "En attente de confirmation", confirmed: "Confirmée", rejected: "Non disponible", cancelled: "Annulée" },
  },
};

/** Owner notifications are always in Spanish. */
export const ownerCopy = {
  subject: {
    created_pending: "Nueva solicitud de reserva pendiente · {code}",
    created_confirmed: "Nueva reserva confirmada · {code}",
    cancelled: "Reserva cancelada por el cliente · {code}",
    modified: "Reserva modificada por el cliente · {code}",
  } as Record<string, string>,
  heading: {
    created_pending: "Nueva reserva pendiente de revisar",
    created_confirmed: "Nueva reserva confirmada automáticamente",
    cancelled: "Un cliente ha cancelado su reserva",
    modified: "Un cliente ha modificado su reserva",
  } as Record<string, string>,
  open: "Abrir en el panel",
  email: "Correo",
  phone: "Teléfono",
};
