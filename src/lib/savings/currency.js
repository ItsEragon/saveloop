export const SUPPORTED_CURRENCIES = Object.freeze([
  Object.freeze({ code: "INR", exponent: 2, locale: "en-IN" }),
  Object.freeze({ code: "USD", exponent: 2, locale: "en-US" }),
  Object.freeze({ code: "EUR", exponent: 2, locale: "en-IE" }),
  Object.freeze({ code: "GBP", exponent: 2, locale: "en-GB" }),
]);

const BY_CODE = new Map(SUPPORTED_CURRENCIES.map((currency) => [currency.code, currency]));

export function getCurrency(code) {
  return BY_CODE.get(code) ?? null;
}

export function localeForCurrency(code) {
  return getCurrency(code)?.locale ?? "en-US";
}

export function formatMoney(minorUnits, currency) {
  const info = getCurrency(currency);
  if (!info || !Number.isSafeInteger(minorUnits)) return String(minorUnits);
  const majorUnits = minorUnits / 10 ** info.exponent;
  return new Intl.NumberFormat(info.locale, {
    style: "currency",
    currency: info.code,
    minimumFractionDigits: 0,
    maximumFractionDigits: info.exponent,
  }).format(majorUnits);
}
