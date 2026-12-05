/* i18n — loads locales/en.json and locales/bn.json, exposes t(), num(), date helpers */
const CODES = ["en", "bn"];
const dicts = {};
export let lang = "en";

export async function loadLocales() {
  await Promise.all(CODES.map(async code => {
    const res = await fetch(`locales/${code}.json`, { cache: "no-cache" });
    if (!res.ok) throw new Error(`Cannot load locales/${code}.json (HTTP ${res.status})`);
    dicts[code] = await res.json();
  }));
}

export function setLang(code) {
  lang = CODES.includes(code) ? code : "en";
  document.documentElement.lang = lang;
  try { localStorage.setItem("gd03.lang", lang); } catch (_) { /* storage blocked */ }
}
export const savedLang = () => { try { return localStorage.getItem("gd03.lang"); } catch (_) { return null; } };

const lookup = (dict, key) => key.split(".").reduce((o, k) => (o == null ? undefined : o[k]), dict);
const locale = () => (lang === "bn" ? "bn-BD" : "en-BD");

export const numId = n => new Intl.NumberFormat(locale(), { useGrouping: false }).format(Number(n) || 0);
export const num = n => new Intl.NumberFormat(locale()).format(Number(n) || 0);

function resolve(p) {
  if (typeof p === "number") return num(p);
  if (p && typeof p === "object" && "ref" in p) return numId(p.ref);   // {ref:1042} → plain localized digits, no grouping
  if (p && typeof p === "object" && "k" in p) return t(p.k);   // {k:"demo.customers.rahim"} translated at render time
  return p ?? "";
}

/** Translate a key. {name} placeholders are filled from params. Falls back to English, then to the key. */
export function t(key, params) {
  let text = lookup(dicts[lang], key) ?? lookup(dicts.en, key) ?? key;
  if (params) text = text.replace(/\{(\w+)\}/g, (m, k) => (k in params ? resolve(params[k]) : m));
  return text;
}

export const fmtDate = d => new Date(d).toLocaleDateString(locale(), { day: "2-digit", month: "short", year: "numeric" });
export const fmtTime = d => new Date(d).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
export const fmtWeekday = d => new Date(d).toLocaleDateString(locale(), { weekday: "long" });

/** Fill static markup: data-i18n (text), data-i18n-ph (placeholder), data-i18n-title, data-i18n-aria */
export function applyStatic(root = document) {
  root.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  root.querySelectorAll("[data-i18n-title]").forEach(el => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll("[data-i18n-aria]").forEach(el => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
  document.title = t("app.title");
}
