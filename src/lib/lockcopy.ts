/** Display rules shared by the dashboard and the portal. */

export type SubmissionStatus = "pending" | "submitted" | "approved" | "rejected";

/** Estado da resposta → etiqueta mostrada ao utilizador. */
export function answerLabel(status: SubmissionStatus | null | undefined): "empty" | "sent" | "approved" | "adjust" {
  switch (status) {
    case "submitted":
      return "sent";
    case "approved":
      return "approved";
    case "rejected":
      return "adjust";
    default:
      return "empty";
  }
}

export function requestLinkState(r: { revoked_at: string | null; expires_at: string; status?: string }, now = new Date()): "active" | "revoked" | "expired" {
  if (r.revoked_at || r.status === "archived") return "revoked";
  if (new Date(r.expires_at).getTime() <= now.getTime()) return "expired";
  return "active";
}

export const isFileField = (type: string) => type === "image" || type === "file";

export const fmtDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "no deadline";

export const fmtMb = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1e3))} KB` : `${(bytes / 1e6).toFixed(1)} MB`);

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");


/** Valid organization slug: 3–40 chars, lowercase, digits and hyphens. */
export function orgSlug(name: string, suffix: string) {
  const base = slugify(name).slice(0, 30).replace(/-+$/, "") || "agency";
  return `${base.length < 2 ? base + "x" : base}-${suffix}`.slice(0, 40);
}

/** English text for database error codes (older SQL raises them with non-English messages). */
const DB_ERRORS: Record<string, string> = {
  conta_sem_plano: "Your subscription needs attention before you can create new requests.",
  limite_pedidos: "You've reached your plan's limit of active requests. Requests already open keep receiving content.",
  sem_espaco: "No storage left on your plan. Delete files or upgrade.",
  ultimo_proprietario: "The account must keep at least one owner.",
  limite_membros: "You've reached your plan's user limit.",
  solo_seats: "The Solo plan includes 1 user. Remove teammates and pending invites in Team first, or choose Agency.",
  convite_sessao: "Sign in first to accept this invite.",
  convite_invalido: "This invite has expired or was already used.",
  convite_email: "This invite was sent to a different email. Sign in with that email.",
  sem_permissoes: "You don't have access to this.",
  link_invalido: "This link is no longer available.",
  campo_inexistente: "This field doesn't belong to this request.",
  texto_longo: "This text is longer than the field allows.",
  campo_trancado: "This field was already approved by the agency.",
  not_repeatable: "This page can't be repeated.",
  too_many_copies: "You can add up to 20 of this page.",
  copy_not_empty: "Clear this page's answers and files before removing it.",
  ficheiro_invalido: "The file is empty or larger than 50 MB.",
  ficheiro_inexistente: "This file doesn't belong to this request.",
  tipo_negado: "This file type isn't accepted in this field.",
  caminho_invalido: "The storage path doesn't match this request.",
  modelo_inexistente: "Template not found.",
  no_access: "You don't have access to this.",
  template_name_required: "Give the template a name.",
  template_limit: "You can keep up to 50 saved templates. Delete one first.",
  template_empty: "The template needs at least one question.",
};

/** Database errors arrive as "code — message"; show readable English text. */
export function friendlyError(e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  const parts = msg.split(" — ");
  if (parts.length < 2) return DB_ERRORS[msg.trim()] ?? msg;
  const code = (parts[0] ?? "").trim().split(/\s+/).pop() ?? "";
  return DB_ERRORS[code] ?? parts.slice(1).join(" — ");
}

const EVENT_TEXT: Record<string, string> = {
  file_removed: "Removed a file",
  request_created: "Request created",
  request_assigned: "Request assigned",
  text_saved: "Client updated a text",
  file_added: "Client uploaded a file",
  field_approved: "Agency approved a field",
  field_adjust_requested: "Agency requested a change",
  link_revoked: "Link switched off",
  link_reopened: "Link reactivated",
  reminder_sent: "Reminder sent",
  client_sent: "Client sent the content for review",
};

export function eventText(kind: string, detail: unknown) {
  const d = (detail ?? {}) as Record<string, unknown>;
  const label = typeof d["label"] === "string" ? ` '${d["label"]}'` : "";
  const name = typeof d["name"] === "string" ? `: ${d["name"]}` : "";
  const base = EVENT_TEXT[kind] ?? kind.replace(/_/g, " ");
  return base.charAt(0).toUpperCase() + base.slice(1) + label + name;
}

export const ACCEPTED_UPLOADS = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/svg+xml", "image/gif", "application/pdf"];
export const IMAGE_UPLOADS = ACCEPTED_UPLOADS.filter((t) => t.startsWith("image/"));
/** Types a field accepts: its own list, else images only for image fields, else every supported type. */
export function uploadsFor(fieldType: string, allowed?: string[] | null) {
  return allowed && allowed.length ? allowed : fieldType === "image" ? IMAGE_UPLOADS : ACCEPTED_UPLOADS;
}
const LABELS: Record<string, string> = { "image/jpeg": "JPG", "image/png": "PNG", "image/webp": "WebP", "image/heic": "HEIC", "image/svg+xml": "SVG", "image/gif": "GIF", "application/pdf": "PDF" };
export const uploadLabel = (types: string[]) => types.map((t) => LABELS[t] ?? t.split("/").pop()?.toUpperCase()).join(", ");
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

/** Validates a file before upload. Returns the error message or null. */
export function uploadProblem(file: { name: string; size: number; type: string }, allowed?: string[] | null) {
  const type = file.type || (file.name.toLowerCase().endsWith(".heic") ? "image/heic" : "");
  const list = allowed && allowed.length ? allowed : ACCEPTED_UPLOADS;
  if (!list.includes(type)) return `${file.name}: file type not accepted`;
  if (file.size <= 0) return `${file.name}: empty file`;
  if (file.size > MAX_UPLOAD_BYTES) return `${file.name}: larger than 50 MB`;
  return null;
}
