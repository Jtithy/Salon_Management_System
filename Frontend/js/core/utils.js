import { t, num } from "./i18n.js";

export const $ = (sel, scope = document) => scope.querySelector(sel);
export const $$ = (sel, scope = document) => [...scope.querySelectorAll(sel)];
export const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const money = v => `৳ ${num(Math.max(0, Number(v) || 0))}`;
export const initials = name => String(name || "?").trim().split(/\s+/).slice(0, 2).map(w => Array.from(w)[0] || "").join("").toUpperCase();

/** Display name of a seeded (nameKey) or user-created (name) entity */
export const nameOf = e => (!e ? "—" : e.nameKey ? t(e.nameKey) : e.name);
/** Reference usable inside activity params so it is translated at render time */
export const nameRef = e => (!e ? "—" : e.nameKey ? { k: e.nameKey } : e.name);
export const catOf = e => (e.catKey ? t(e.catKey) : e.category);
export const roleOf = e => (e.roleKey ? t(e.roleKey) : e.role);

const PILL = { in_service: "in-service", on_duty: "in-service", completed: "completed", paid: "in-service", instock: "in-service", off_duty: "completed", checked_in: "completed", cancelled: "cancelled", low: "cancelled" };
export const statusPill = code => `<span class="status-pill ${PILL[code] || ""}">${esc(t("status." + code))}</span>`;

export function clientCell(label, i = 0) {
  const alt = i % 3 === 1 ? "alt-1" : i % 3 === 2 ? "alt-2" : "";
  return `<div class="client-cell"><span class="client-avatar ${alt}">${esc(initials(label))}</span><span>${esc(label)}</span></div>`;
}
export const emptyRow = (cols, key) => `<tr><td colspan="${cols}" class="empty-row">${esc(t(key))}</td></tr>`;
export const setText = (sel, value) => { const el = $(sel); if (el) el.textContent = value; };
