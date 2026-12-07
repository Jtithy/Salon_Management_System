import { t, num, fmtWeekday, fmtDate, fmtTime } from "../core/i18n.js";
import { $, esc, money, setText, initials, nameOf, catOf, clientCell, statusPill, emptyRow } from "../core/utils.js";
import { state, CHANNELS, channelTotals, revenue, duesTotal, dueInvoices, clientsServed, queueCount, onDuty, customerById, serviceById, staffById } from "../core/store.js";
import { openWalkin } from "./queue.js";
import { openDues } from "./billing.js";
import { exportSummary } from "./reports.js";

export function init() {
  $("#exportDemoBtn").addEventListener("click", exportSummary);
  $("#dismissNotice").addEventListener("click", () => $("#welcomeNotice").remove());
  $("#dashAddWalkin").addEventListener("click", openWalkin);
  $("#reviewDuesBtn").addEventListener("click", () => openDues());
}

const greetingKey = () => { const h = new Date().getHours(); return h < 12 ? "morning" : h < 17 ? "afternoon" : h < 20 ? "evening" : "night"; };

export function render() {
  setText("#dashEyebrow", `${fmtWeekday(new Date())} · ${t("dashboard.eyebrow")}`);
  setText("#greetingText", t("greeting." + greetingKey()));
  setText("#greetingName", t("demo.ownerFirst"));

  const total = revenue(), channels = channelTotals();
  setText("#revenueStat", money(total));
  setText("#revTrend", `${num(12.8)}%`);
  setText("#clientsStat", num(clientsServed()));
  setText("#clientTrend", `${num(8.2)}%`);
  setText("#duesStat", money(duesTotal()));
  setText("#duesInvoices", t("dashboard.invoicesCount", { n: dueInvoices().length }));
  const duty = onDuty().length;
  setText("#dutyStat", num(duty));
  setText("#staffAllStat", num(state.staff.length));
  setText("#staffOffText", t("dashboard.staffOff", { n: state.staff.length - duty }));
  setText("#waitingCount", num(queueCount("waiting")));
  setText("#servingCount", num(queueCount("in_service")));
  setText("#avgWait", t("time.minutes", { n: 12 }));

  const names = state.customers.slice(0, 3).map(c => initials(nameOf(c)));
  $("#clientAvatars").innerHTML = names.map(n => `<span>${esc(n)}</span>`).join("") + `<span class="more-avatar">+${num(Math.max(0, clientsServed() - 3))}</span>`;

  /* queue preview */
  const active = state.queue.filter(q => q.status === "waiting" || q.status === "in_service").slice(0, 5);
  $("#dashboardQueueBody").innerHTML = active.map((q, i) =>
    `<tr><td>${clientCell(nameOf(customerById(q.customerId)), i)}</td><td>${esc(nameOf(serviceById(q.serviceId)))}</td><td>${esc(q.staffId ? nameOf(staffById(q.staffId)) : t("common.anyBarber"))}</td><td>${statusPill(q.status)}</td></tr>`
  ).join("") || emptyRow(4, "queue.empty");

  /* payment overview */
  setText("#paymentTotal", money(total));
  setText("#donutValue", `৳${num(Math.round(total / 100) / 10)}${t("common.thousandSuffix")}`);
  let acc = 0;
  const stops = CHANNELS.map(c => { const from = acc; acc += total ? channels[c] / total * 100 : 0; return `var(--ch-${c}) ${from}% ${acc}%`; });
  $("#donut").style.background = `conic-gradient(${stops.join(",")})`;
  $("#paymentLegend").innerHTML = CHANNELS.map(c => `<div><i class="legend-square ${c}"></i><span>${esc(t("pay." + c))}</span><b>${money(channels[c])}</b></div>`).join("");

  /* activity */
  $("#activityList").innerHTML = state.activity.map(a => {
    const when = a.ago === 0 ? t("time.justNow") : a.ago < 60 ? t("time.minAgo", { n: a.ago }) : t("time.hrAgo", { n: Math.round(a.ago / 60) });
    return `<div class="activity-item"><span class="activity-icon">${esc(a.icon)}</span><div class="activity-copy"><strong>${esc(t(a.key + ".title", a.params))}</strong><p>${esc(t(a.key + ".detail", a.params))}</p></div><span class="activity-time">${esc(when)}</span></div>`;
  }).join("");
}
