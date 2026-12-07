import en from '@/../public/locales/en.json';
import bn from '@/../public/locales/bn.json';

const translations = { en, bn };
const SUPPORTED_LOCALES = ['en', 'bn'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

let currentLocale: Locale = 'en';

export function setLocale(locale: string) {
  if (SUPPORTED_LOCALES.includes(locale as Locale)) {
    currentLocale = locale as Locale;
  }
}

export function getLocale(): Locale {
  return currentLocale;
}

function lookup(obj: Record<string, unknown>, key: string): string {
  const value = key.split('.').reduce((o: unknown, k: string) => {
    if (o && typeof o === 'object' && k in o) {
      return (o as Record<string, unknown>)[k];
    }
    return undefined;
  }, obj);
  return String(value ?? '');
}

function resolveParam(param: unknown, tFunc: (key: string, params?: Record<string, unknown>) => string): string {
  if (typeof param === 'number') return param.toLocaleString();
  if (param && typeof param === 'object' && 'ref' in param) return (param as { ref: number }).ref.toLocaleString();
  if (param && typeof param === 'object' && 'k' in param) return tFunc((param as { k: string }).k);
  return String(param ?? '');
}

export function t(key: string, params?: Record<string, unknown>): string {
  let text = lookup(translations[currentLocale], key) ?? lookup(translations.en, key) ?? key;
  if (params) {
    text = text.replace(/\{(\w+)\}/g, (_, k) => (k in params ? resolveParam(params[k], t) : `{${k}}`));
  }
  return text;
}

export function formatNumber(num: number, locale?: Locale): string {
  return new Intl.NumberFormat(locale === 'bn' ? 'bn-BD' : 'en-BD').format(num);
}

export function formatCurrency(num: number, locale?: Locale): string {
  return `৳ ${formatNumber(num, locale)}`;
}

export function formatDate(date: Date | string, locale?: Locale): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString(locale === 'bn' ? 'bn-BD' : 'en-BD', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTime(date: Date | string, locale?: Locale): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleTimeString(locale === 'bn' ? 'bn-BD' : 'en-BD', {
    hour: '2-digit',
    minute: '2-digit',
  });
}