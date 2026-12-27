<template>
<div class="languages">
  <button
    v-for="language in languages"
    :key="language.code"
    :class="['row-btn', { on: language.code === current }]"
    :lang="language.code"
    :aria-pressed="language.code === current ? 'true' : 'false'"
    @click="$emit('pick', language.code)"
  >
    <img class="flag" :src="flags[language.code]" alt="">
    <span class="name">{{ language.name }}</span>
    <AppIcon v-if="language.code === current" name="check" />
  </button>
</div>
</template>

<script>
import AppIcon from './AppIcon.vue';
import { getLanguage, LANGUAGES } from '../i18n';
import en from '../assets/look/flags/en.webp';
import pl from '../assets/look/flags/pl.webp';
import de from '../assets/look/flags/de.webp';
import es from '../assets/look/flags/es.webp';
import cs from '../assets/look/flags/cs.webp';

// Every language with its painted flag and own name, and the current one ticked
export default {
name: 'LanguageList',
components: { AppIcon },
emits: ['pick'],
data() {
  return { languages: LANGUAGES, flags: { en, pl, de, es, cs } };
},
computed: {
  current() {
    return getLanguage().code;
  }
}
};
</script>

<style scoped>
.languages {
display: flex;
flex-direction: column;
gap: 8px;
}
.flag { flex: none; width: 48px; height: 36px; }
.name { flex: 1; }
.on { background: var(--yellow); }
.on .app-icon { stroke-width: 3; }
</style>
