<template>
<BottomSheet :title="$t(choosingLanguage ? 'menu.language' : 'menu.title')" @close="$emit('close')">
  <LanguageList v-if="choosingLanguage" class="language-list" @pick="pickLanguage" />
  <div v-else class="rows">
    <button class="row" @click="$emit('navigate', 'notifications')">
      <span class="row-name">{{ $t('notifications.title') }}</span>
      <span class="row-note">{{ notificationNote }}</span>
      <AppIcon name="next" :size="18" />
    </button>
    <button class="row" @click="$emit('navigate', 'backup')">
      <span class="row-name">{{ $t('backup.title') }}</span>
      <AppIcon name="next" :size="18" />
    </button>
    <!-- The globe helps to find this in a language you can't read -->
    <button class="row" @click="choosingLanguage = true">
      <AppIcon name="globe" />
      <span class="row-name">{{ $t('menu.language') }}</span>
      <span class="row-note">{{ languageName }}</span>
      <AppIcon name="next" :size="18" />
    </button>
    <button class="row" @click="$emit('navigate', 'about')">
      <span class="row-name">{{ $t('about.title') }}</span>
      <AppIcon name="next" :size="18" />
    </button>
  </div>
</BottomSheet>
</template>

<script>
import AppIcon from './AppIcon.vue';
import BottomSheet from './BottomSheet.vue';
import LanguageList from './LanguageList.vue';
import { getLanguage, setLanguage, t } from '../i18n';
import { notificationManager } from '../utils/notifications';

export default {
name: 'SettingsMenu',
components: { AppIcon, BottomSheet, LanguageList },
emits: ['close', 'navigate'],
data() {
  return { choosingLanguage: false };
},
computed: {
  languageName() {
    return getLanguage().name;
  },
  notificationNote() {
    const settings = notificationManager.getSettings();
    const allowed = 'Notification' in window && Notification.permission === 'granted';
    return allowed && settings.enabled ? t('common.on') + ', ' + settings.time : t('common.off');
  }
},
methods: {
  // Back to the menu, so the new language shows right away
  pickLanguage(code) {
    setLanguage(code);
    this.choosingLanguage = false;
  }
}
};
</script>

<style scoped>
.rows { margin-top: 6px; }
.language-list { margin-top: 14px; }
.row {
width: 100%;
min-height: 60px;
display: flex;
align-items: center;
gap: 10px;
border: 0;
border-bottom: 1px solid var(--line);
background: none;
text-align: left;
}
.row-name { flex: 1; font-size: 18px; font-weight: 800; }
.row-note { font-size: 15px; color: var(--muted); }
</style>
