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
    {{ language.name }}
    <AppIcon v-if="language.code === current" name="check" />
  </button>
</div>
</template>

<script>
import AppIcon from './AppIcon.vue';
import { getLanguage, LANGUAGES } from '../i18n';

// Every language under its own name, with the current one ticked
export default {
name: 'LanguageList',
components: { AppIcon },
emits: ['pick'],
data() {
  return { languages: LANGUAGES };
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
.on { background: var(--yellow); }
.on .app-icon { stroke-width: 3; }
</style>
