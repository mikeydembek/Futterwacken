// The languages of the app and how a text is looked up.
// No Vue in here: the push server (api/) uses this file too.
import en from './en.js';
import pl from './pl.js';
import de from './de.js';
import es from './es.js';
import cs from './cs.js';

const TEXTS = { en, pl, de, es, cs };

// Each language under its own name. The locale is for dates.
export const LANGUAGES = [
  { code: 'en', name: 'English', locale: 'en-GB' },
  { code: 'pl', name: 'Polski', locale: 'pl-PL' },
  { code: 'de', name: 'Deutsch', locale: 'de-DE' },
  { code: 'es', name: 'Español', locale: 'es-ES' },
  { code: 'cs', name: 'Čeština', locale: 'cs-CZ' }
];

export function isLanguage(code) {
  return LANGUAGES.some(function(language) { return language.code === code; });
}

// Which form of a list goes with this number: one, a few, many
function pluralForm(code, n, forms) {
  if (n === 1) return forms[0];
  if (code === 'cs' && n >= 2 && n <= 4) return forms[1];
  if (code === 'pl' && n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) return forms[1];
  return forms[forms.length - 1];
}

// The text for a key, with {name} replaced by values.name.
// A text with several forms picks one by values.n.
export function translate(code, key, values) {
  const texts = isLanguage(code) ? TEXTS[code] : en;
  let text = texts[key];
  if (Array.isArray(text)) text = pluralForm(code, values.n, text);
  return text.replace(/\{(\w+)\}/g, function(match, name) {
    return values && values[name] !== undefined ? values[name] : match;
  });
}
