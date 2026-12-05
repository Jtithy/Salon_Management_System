import { t } from "../core/i18n.js";
import { $, esc } from "../core/utils.js";
import { state } from "../core/store.js";
import { optionsHTML } from "../core/options.js";
import { toast } from "../core/ui.js";

export const salonName = () => state.settings.salonName || t("demo.salonName");

export function init({ onLanguage }) {
  $("#saveSettingsBtn").addEventListener("click", () => {
    const name = $("#businessNameInput").value.trim();
    if (!name) return toast(t("settings.errName"), "error");
    state.settings.salonName = name === t("demo.salonName") ? null : name;
    try { localStorage.setItem("gd03.salon", name); } catch (_) { /* storage blocked */ }
    onLanguage($("#settingsLanguage").value);
    toast(t("settings.toastSaved"));
  });
  $("#resetDemoBtn").addEventListener("click", () => {
    try { localStorage.removeItem("gd03.salon"); } catch (_) { /* ignore */ }
    location.reload();
  });
  try { const saved = localStorage.getItem("gd03.salon"); if (saved) state.settings.salonName = saved; } catch (_) { /* ignore */ }
}

export function render({ lang }) {
  $("#branchName").textContent = salonName();
  const input = $("#businessNameInput");
  if (document.activeElement !== input) input.value = salonName();
  $("#businessTypeInput").innerHTML = `<option value="mens" selected>${esc(t("settings.modeMens"))}</option><option value="ladies" disabled>${esc(t("settings.modeLadies"))}</option><option value="unisex" disabled>${esc(t("settings.modeUnisex"))}</option>`;
  $("#settingsLanguage").innerHTML = optionsHTML([{ value: "en", label: "English" }, { value: "bn", label: "বাংলা (Bangla)" }], lang);
}
