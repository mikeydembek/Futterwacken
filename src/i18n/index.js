// The language the app is shown in. Texts are in the file of each language.
import { reactive } from 'vue';
import { LANGUAGES, isLanguage, translate } from './translate.js';

export { LANGUAGES };

const STORAGE_KEY = 'language';

function savedLanguage() {
  const code = localStorage.getItem(STORAGE_KEY);
  return isLanguage(code) ? code : null;
}

// The first language of the phone that the app has
function phoneLanguage() {
  const codes = (navigator.languages || [navigator.language || '']).map(function(tag) {
    return tag.slice(0, 2).toLowerCase();
  });
  return codes.find(isLanguage) || 'en';
}

const state = reactive({ code: savedLanguage() || phoneLanguage() });
document.documentElement.lang = state.code;

export function hasChosenLanguage() {
  return savedLanguage() !== null;
}

export function getLanguage() {
  return LANGUAGES.find(function(language) { return language.code === state.code; });
}

// Shows the app in this language, without saving the choice
export function previewLanguage(code) {
  state.code = code;
  document.documentElement.lang = code;
}

export function setLanguage(code) {
  previewLanguage(code);
  localStorage.setItem(STORAGE_KEY, code);
}

export function t(key, values) {
  return translate(state.code, key, values);
}

export function formatDate(date, options) {
  return new Date(date).toLocaleDateString(getLanguage().locale, options);
}

// Month and weekday names start with a small letter in some languages
export function capitalise(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
