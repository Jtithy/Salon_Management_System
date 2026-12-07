import { t } from "./i18n.js";
import { state, CHANNELS } from "./store.js";
import { nameOf, money } from "./utils.js";

export const staffOptions = () => [
  { value: "", label: t("common.anyBarber") },
  ...state.staff.filter(s => s.status === "on_duty").map(s => ({ value: s.id, label: nameOf(s) }))
];
export const serviceOptions = () => state.services.map(s => ({ value: s.id, label: `${nameOf(s)} — ${money(s.price)}` }));
export const channelOptions = () => CHANNELS.map(c => ({ value: c, label: t("pay." + c) }));
export const optionsHTML = (opts, selected) => opts.map(o => `<option value="${o.value}"${String(o.value) === String(selected) ? " selected" : ""}>${o.label}</option>`).join("");
