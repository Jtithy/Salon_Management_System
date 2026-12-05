import { t, num, fmtDate } from "../core/i18n.js";
import { $, esc, money, nameOf, clientCell, emptyRow } from "../core/utils.js";
import { state, addCustomer } from "../core/store.js";
import { openForm, toast } from "../core/ui.js";

function lastVisit(c) {
  if (!c.lastTs) return t("customers.noVisits");
  const d = new Date(c.lastTs), now = new Date();
  const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86400000);
  return diff === 0 ? t("time.today") : diff === 1 ? t("time.yesterday") : fmtDate(d);
}

export function init() {
  $("#customerSearch").addEventListener("input", render);
  $("#addCustomerBtn").addEventListener("click", () => openForm({
    eyebrowKey: "customers.eyebrow", titleKey: "customers.add",
    fields: [
      { name: "name", labelKey: "common.name", required: true, placeholderKey: "customers.namePh" },
      { name: "phone", labelKey: "common.phone", type: "tel", required: true, placeholderKey: "common.phonePh" }
    ],
    onSubmit: d => {
      if (!addCustomer(d)) { toast(t("customers.errDuplicate"), "error"); return false; }
      toast(t("common.added"));
    }
  }));
}

export function render() {
  const term = $("#customerSearch").value.trim().toLowerCase();
  const rows = state.customers.filter(c => `${nameOf(c)} ${c.phone}`.toLowerCase().includes(term));
  $("#customersBody").innerHTML = rows.map((c, i) =>
    `<tr><td>${clientCell(nameOf(c), i)}</td><td>${esc(c.phone || "—")}</td><td>${num(c.visits)}</td><td>${money(c.spend)}</td><td>${esc(lastVisit(c))}</td></tr>`
  ).join("") || emptyRow(5, "customers.noMatch");
}
