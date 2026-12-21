// URLs that must return "410 Gone": spam posts injected into the old WordPress site.
// A 410 tells search engines to drop them from the index quickly.
export const GONE_PATHS = new Set<string>([
  "/top-1xbet-promo-codes-ghana-mobile-app-guide-for-bangladeshi-players/",
  "/nouveau-code-bonus-1xbet-algerie-guide-complet-inscription-et-verification/",
  "/1xbet-fth-dlyl-lbwns-wlaarwd-ltrhyby-fy-lmrt/",
  "/1xbet-thmyl-fwry-fy-lmrt-dlyl-shml-llmstkhdmyn/",
  "/officiel-1xbet-apk-canada-etapes-et-methodes-pour-les-joueurs-algeriens/",
  "/telecharger-1xbet-en-algerie-guide-complet-et-astuces-pour-l-application-mobile/",
  "/jack-casino-osterreich-kompletter-guide-zu-bonus-zahlungsmethoden-live-casino-sportwetten-2024/",
  "/lolo-casino-osterreich-app-und-mobile-guide/",
  "/1xbet-apk-registration-steps-for-bangladeshi-players/",
  "/amunra-casino-bonus-app-mobile-guide-fur-osterreichische-spieler/",
  "/test-post-21b7c6e1-9f57-4fd1-a091-337ea340058b-8a1d37231d21175e/"
]);

/** Catches other injected gambling/spam URLs (e.g. ones Google indexed but we never saw). */
export const SPAM_PATTERN = /(1xbet|casino|betting|bet-?app|promo-?code|slot-?machine|amunra|apk-?download|telecharger-1xbet)/i;
