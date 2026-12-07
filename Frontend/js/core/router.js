import { $, $$ } from "./utils.js";
import { t } from "./i18n.js";

export const ROUTES = ["dashboard", "queue", "billing", "customers", "services", "staff", "inventory", "reports", "settings"];
export let current = "dashboard";
let onChange = () => {};

const fromHash = () => { const r = location.hash.replace(/^#\/?/, ""); return ROUTES.includes(r) ? r : "dashboard"; };

export function show() {
  $$(".page-view").forEach(v => v.classList.toggle("active", v.id === `page-${current}`));
  $$("[data-route]").forEach(a => a.classList.toggle("active", a.dataset.route === current));
  $("#currentBreadcrumb").textContent = t(`nav.${current}`);
}
export const go = route => { location.hash = `#/${route}`; };

export function initRouter(callback) {
  onChange = callback;
  const sync = () => {
    current = fromHash();
    show();
    closeSidebar();
    window.scrollTo({ top: 0 });
    onChange(current);
  };
  window.addEventListener("hashchange", sync);
  sync();
}
export function closeSidebar() { $("#sidebar").classList.remove("open"); $("#scrim").classList.remove("on"); }
export function toggleSidebar() { $("#sidebar").classList.toggle("open"); $("#scrim").classList.toggle("on"); }
