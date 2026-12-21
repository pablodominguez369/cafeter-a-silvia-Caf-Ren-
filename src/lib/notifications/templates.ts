import type { Locale } from "@/i18n/routing";
import type { PublicReservation } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { customerCopy, ownerCopy } from "./i18n";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const fill = (tpl: string, vars: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

function layout(content: string) {
  return `<!doctype html><html><body style="margin:0;background:#f7f2e8;font-family:Helvetica,Arial,sans-serif;color:#2b211b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f2e8;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fcfaf5;border:1px solid #e2d3b7;border-radius:18px;overflow:hidden">
<tr><td style="background:#2a3122;padding:28px 32px;text-align:center">
<div style="font-family:Georgia,'Times New Roman',serif;font-size:28px;color:#fcfaf5;letter-spacing:.5px">Café René</div>
<div style="font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#dcc485;margin-top:6px">Burgos</div>
</td></tr>
<tr><td style="padding:32px">${content}</td></tr>
</table></td></tr></table></body></html>`;
}

function detailsTable(rows: [string, string][]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border-collapse:collapse">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:10px 0;border-bottom:1px solid #efe6d4;color:#6b5a4c;font-size:13px;width:38%">${esc(k)}</td><td style="padding:10px 0;border-bottom:1px solid #efe6d4;font-size:15px;font-weight:600">${esc(v)}</td></tr>`,
    )
    .join("")}</table>`;
}

function button(href: string, label: string) {
  return `<p style="margin:24px 0 8px"><a href="${esc(href)}" style="display:inline-block;background:#374029;color:#fcfaf5;text-decoration:none;padding:13px 26px;border-radius:999px;font-weight:600;font-size:14px">${esc(label)}</a></p>`;
}

export function customerEmail(kind: string, r: PublicReservation, manageUrl: string | null) {
  const locale = (r.locale in customerCopy ? r.locale : "es") as Locale;
  const c = customerCopy[locale];
  const date = formatDate(r.date, locale);
  const vars = { name: r.customer_name };
  const rows: [string, string][] = [
    [c.labels.code, r.code],
    [c.labels.date, date],
    [c.labels.time, r.start_time],
    [c.labels.party, String(r.party_size)],
    [c.labels.status, c.status[r.status] ?? r.status],
  ];
  if (r.notes) rows.push([c.labels.notes, r.notes]);

  const showManage = kind !== "cancelled" && kind !== "rejected";
  const manageHtml = showManage
    ? manageUrl
      ? `${button(manageUrl, c.manage)}<p style="font-size:12px;color:#6b5a4c;margin:0">${esc(c.manageHint)}</p>`
      : `<p style="font-size:13px;color:#6b5a4c">${esc(c.noManage)}</p>`
    : "";

  const html = layout(
    `<h1 style="font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:30px;margin:0 0 12px;color:#1c2117">${esc(c.heading[kind])}</h1>
<p style="font-size:15px;line-height:1.6;margin:0">${esc(fill(c.intro[kind], vars))}</p>
${detailsTable(rows)}${manageHtml}
<p style="font-size:13px;color:#6b5a4c;margin-top:28px">${esc(c.contact)}</p>
<p style="font-size:11px;color:#8f7a5a;margin-top:24px">${esc(c.footer)}</p>`,
  );

  const text = [
    c.heading[kind],
    "",
    fill(c.intro[kind], vars),
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    showManage ? (manageUrl ? `${c.manage}: ${manageUrl}` : c.noManage) : "",
    "",
    c.footer,
  ].join("\n");

  return { subject: c.subject[kind], html, text };
}

export function ownerEmail(kind: string, r: PublicReservation, adminUrl: string) {
  const vars = { code: r.code };
  const rows: [string, string][] = [
    ["Código", r.code],
    ["Fecha", formatDate(r.date, "es")],
    ["Hora", `${r.start_time} – ${r.end_time}`],
    ["Personas", String(r.party_size)],
    ["Nombre", r.customer_name],
    [ownerCopy.email, r.customer_email],
    [ownerCopy.phone, r.customer_phone],
    ["Idioma", r.locale.toUpperCase()],
    ["Estado", customerCopy.es.status[r.status] ?? r.status],
  ];
  if (r.notes) rows.push(["Comentarios", r.notes]);
  const html = layout(
    `<h1 style="font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:26px;margin:0 0 12px;color:#1c2117">${esc(ownerCopy.heading[kind])}</h1>
${detailsTable(rows)}${button(adminUrl, ownerCopy.open)}`,
  );
  const text = [ownerCopy.heading[kind], "", ...rows.map(([k, v]) => `${k}: ${v}`), "", `${ownerCopy.open}: ${adminUrl}`].join("\n");
  return { subject: fill(ownerCopy.subject[kind], vars), html, text };
}
