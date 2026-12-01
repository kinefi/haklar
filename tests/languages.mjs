// Testlerin ortak dil listesi: arayüz dilleri tek kaynaktan (assets/common.js LANGUAGES).
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { LANGUAGES } = require("../assets/common.js");

export const UI_LANGUAGES = Object.keys(LANGUAGES);
export const LOCALES = Object.fromEntries(UI_LANGUAGES.map((code) => [code, LANGUAGES[code].locale]));
// Arama terimi anahtarları: hr/sr/bs ortak "sh"; "de-simple" standart Almanca terimleri kullanır.
export const TERM_LANGUAGES = ["de", "tr", "sh", "ro", "hu", "sl", "en", "sq", "pl", "sk", "bg", "uk", "ar", "fa"];
