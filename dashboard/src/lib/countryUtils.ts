import { SUPPORTED_COUNTRIES, COMMISSION_TABLES } from './constants';

export async function detectUserLocation(): Promise<string> {
  try {
    const res = await fetch("https://get.geojs.io/v1/ip/geo.json");
    const data = await res.json();
    return data.country_code || "KE"; // fallback Kenya
  } catch (e) {
    console.error("Geo detection failed, defaulting to Kenya");
    return "KE";
  }
}

export function getCommissionTable(countryCode: string): Record<string, number> {
  switch (countryCode) {
    case "KE": return COMMISSION_TABLES.kenya;
    case "EG": return COMMISSION_TABLES.egypt;
    case "DZ": return COMMISSION_TABLES.algeria;
    case "SN": return COMMISSION_TABLES.senegal;
    case "CI": return COMMISSION_TABLES.ivory_coast;
    case "MA": return COMMISSION_TABLES.morocco;
    default: return COMMISSION_TABLES.kenya; // fallback
  }
}

export function getCountryByCode(code: string) {
  return SUPPORTED_COUNTRIES.find(c => c.code === code) || SUPPORTED_COUNTRIES[0];
}

export function getCurrencyByCountryCode(code: string): string {
  const country = getCountryByCode(code);
  return country.currency;
}

export function getCommissionRate(countryCode: string, categoryName: string): number {
  const table = getCommissionTable(countryCode);
  return table[categoryName] || table['General'] || 15.0; // fallback to general or 15%
}