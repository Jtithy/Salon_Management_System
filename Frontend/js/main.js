/* GD-03 Men's Salon Management Suite — bootstrap */
import { loadLocales, setLang, savedLang, applyStatic, lang, t, fmtDate } from "./core/i18n.js";
import { $, $$, initials } from "./core/utils.js";
import { subscribe, lowStock, dueInvoices } from "./core/store.js";
import { initRouter, show, go, toggleSidebar, closeSidebar } from "./core/router.js";
import { initDialogs, toast } from "./core/ui.js";
import * as dashboard from "./views/dashboard.js";
import * as queue from "./views/queue.js";
import * as billing from "./views/billing.js";
import * as customers from "./views/customers.js";
import * as services from "./views/services.js";
import * as staff from "./views/staff.js";
import * as inventory from "./views/inventory.js";
import * as reports from "./views/reports.js";
import * as settings from "./views/settings.js";

function changeLanguage(code) {
  setLang(code);
  renderAll();
}

function renderAll() {
  applyStatic();
  show();
  $("#todayLabel").textContent = fmtDate(new Date());
  const ownerInitials = initials(t("demo.ownerFirst"));
  $("#sideAvatar").textContent = ownerInitials; $("#topAvatar").textContent = ownerInitials;
  $$("[data-lang]").forEach(b => b.classList.toggle("active", b.dataset.lang === lang));
  $("#notifDot").classList.toggle("on", lowStock().length > 0 || dueInvoices().length > 0);
  settings.render({ lang });
  dashboard.render(); queue.render(); billing.render(); customers.render();
  services.render(); staff.render(); inventory.render(); reports.render();
}

async function boot() {
  try {
    await loadLocales();
  } catch (err) {
    document.body.innerHTML = `<pre style="padding:24px;font:14px/1.6 system-ui">Could not load language files.\n\n${err.message}\n\nRun the app through a local web server (see README.md / serve.ps1) — browsers block fetch() on file:// pages.</pre>`;
    return;
  }
  setLang(savedLang() || "en");

  [dashboard, queue, billing, customers, services, staff, inventory, reports].forEach(v => v.init());
  settings.init({ onLanguage: changeLanguage });
  initDialogs();
  subscribe(renderAll);

  $$("[data-lang]").forEach(b => b.addEventListener("click", () => changeLanguage(b.dataset.lang)));
  $("#mobileMenu").addEventListener("click", toggleSidebar);
  $("#scrim").addEventListener("click", closeSidebar);
  $("#profileMenu").addEventListener("click", () => toast(t("app.profileSoon")));
  $("#notificationButton").addEventListener("click", () =>
    toast(t("app.notifSummary", { stock: lowStock().length, dues: dueInvoices().length })));

  document.addEventListener("keydown", e => {
    const map = { F1: () => queue.openWalkin(), F2: () => go("billing"), F3: () => billing.openDues(), F4: () => go("reports") };
    if (map[e.key]) { e.preventDefault(); map[e.key](); }
    if (e.key === "Escape") closeSidebar();
  });

  initRouter(renderAll);
}
boot();
