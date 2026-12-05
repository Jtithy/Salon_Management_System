import { t, num, fmtDate } from "../core/i18n.js";
import { $, esc, money, nameOf, setText } from "../core/utils.js";
import { state, CHANNELS, channelTotals, revenue, duesTotal, dueInvoices, clientsServed, commissionOf, closeDay } from "../core/store.js";
import { toast } from "../core/ui.js";

const CHECKS = ["check1", "check2", "check3", "check4"];
const ticked = new Set();

export function exportSummary() {
  const ch = channelTotals();
  const lines = [
    t("export.title"),
    `${t("export.generated")}: ${new Date().toLocaleString(document.documentElement.lang === "bn" ? "bn-BD" : "en-BD")}`,
    `${t("export.salon")}: ${$("#branchName").textContent}`,
    "",
    `${t("reports.totalSales")}: ${money(revenue())}`,
    ...CHANNELS.map(c => `  - ${t("pay." + c)}: ${money(ch[c])}`),
    `${t("dashboard.clients")}: ${num(clientsServed())}`,
    `${t("reports.outstanding")}: ${money(duesTotal())} (${t("dashboard.invoicesCount", { n: dueInvoices().length })})`,
    "",
    t("export.note")
  ];
  const url = URL.createObjectURL(new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/plain;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "gd03-aajker-hisab.txt" });
  document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  toast(t("reports.toastExported"));
}

export function init() {
  $("#exportReportBtn").addEventListener("click", exportSummary);
  $("#closingChecklist").addEventListener("change", e => {
    const i = e.target.dataset.check; if (!i) return;
    e.target.checked ? ticked.add(i) : ticked.delete(i);
    updateCloseButton();
  });
  $("#closeDayBtn").addEventListener("click", () => { closeDay(); toast(t("reports.toastClosed")); });
}

function updateCloseButton() {
  const btn = $("#closeDayBtn");
  btn.disabled = state.dayClosed || ticked.size < CHECKS.length;
  btn.textContent = t(state.dayClosed ? "reports.dayClosed" : "reports.closeDay");
}

export function render() {
  const ch = channelTotals();
  setText("#reportSales", money(revenue()));
  setText("#reportCash", money(ch.cash));
  setText("#reportDues", money(duesTotal()));
  $("#reconList").innerHTML = CHANNELS.map(c =>
    `<div><span><i class="legend-square ${c}"></i>${esc(t("pay." + c))}</span><strong>${money(ch[c])}</strong><span class="recon-tag">${esc(t("reports.tag." + c))}</span></div>`
  ).join("");
  $("#closingChecklist").innerHTML = CHECKS.map(k =>
    `<label class="check-item"><input type="checkbox" data-check="${k}"${ticked.has(k) || state.dayClosed ? " checked" : ""}${state.dayClosed ? " disabled" : ""}><span>${esc(t("reports." + k))}</span></label>`
  ).join("");
  updateCloseButton();
  $("#commissionBody").innerHTML = state.staff.map(s =>
    `<tr><td>${esc(nameOf(s))}</td><td>${num(s.commission)}%</td><td><strong>${money(commissionOf(s))}</strong></td></tr>`
  ).join("");
}
