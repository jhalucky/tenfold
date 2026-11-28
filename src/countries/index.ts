import { countryCode as indiaCountryCode } from "./in";

export const supportedCountryCodes = [indiaCountryCode] as const;

export type SupportedCountryCode = (typeof supportedCountryCodes)[number];

export function isSupportedCountryCode(
  value: string,
): value is SupportedCountryCode {
  return (supportedCountryCodes as readonly string[]).includes(value);
}
