<template>
<BottomSheet title="Settings" @close="$emit('close')">
  <div class="rows">
    <button class="row" @click="$emit('navigate', 'notifications')">
      <span class="row-name">Notifications</span>
      <span class="row-note">{{ notificationNote }}</span>
      <AppIcon name="next" :size="18" />
    </button>
    <button class="row" @click="$emit('navigate', 'backup')">
      <span class="row-name">Backup</span>
      <AppIcon name="next" :size="18" />
    </button>
    <button class="row" @click="$emit('navigate', 'about')">
      <span class="row-name">About</span>
      <AppIcon name="next" :size="18" />
    </button>
  </div>
</BottomSheet>
</template>

<script>
import AppIcon from './AppIcon.vue';
import BottomSheet from './BottomSheet.vue';
import { notificationManager } from '../utils/notifications';

export default {
name: 'SettingsMenu',
components: { AppIcon, BottomSheet },
emits: ['close', 'navigate'],
computed: {
  notificationNote() {
    const settings = notificationManager.getSettings();
    const allowed = 'Notification' in window && Notification.permission === 'granted';
    return allowed && settings.enabled ? 'On, ' + settings.time : 'Off';
  }
}
};
</script>

<style scoped>
.rows { margin-top: 6px; }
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
