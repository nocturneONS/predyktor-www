// Jedna reguła: kod nie może używać nazwy, której nie ma. Link „Wiadomości” przestał działać po usunięciu funkcji setNews (29.12.2026, 11:17).
import globals from "globals";
export default [{ ignores: ["src/vendor/**"] }, { files: ["src/**/*.js"], languageOptions: { ecmaVersion: 2024, sourceType: "script", globals: { ...globals.browser, OwlRoute: "readonly" } }, linterOptions: { reportUnusedDisableDirectives: "off" }, rules: { "no-undef": "error" } }];
