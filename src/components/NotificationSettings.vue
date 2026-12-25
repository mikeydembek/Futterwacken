<template>
<div class="notification-settings">
  <PageHeader :title="$t('notifications.title')" picture="bell" back />

  <section>
    <p v-if="browserWarning" class="warning">{{ browserWarning }}</p>

    <template v-if="permissionStatus === 'default'">
      <p class="note first">{{ $t('notifications.intro') }}</p>
      <button class="main-btn" @click="requestPermission">
        <AppIcon name="bell" /> {{ $t('notifications.turnOn') }}
      </button>
    </template>

    <p v-else-if="permissionStatus === 'denied'" class="warning">
      {{ $t('notifications.blocked') }}
    </p>

    <template v-else>
      <div class="row">
        <span id="set-daily">{{ $t('notifications.daily') }}</span>
        <button :class="['switch', { on: settings.enabled }]" aria-labelledby="set-daily" :aria-pressed="settings.enabled" @click="toggle('enabled')">{{ $t(settings.enabled ? 'common.on' : 'common.off') }}</button>
      </div>
      <label class="row">
        <span>{{ $t('notifications.time') }}</span>
        <input type="time" v-model="settings.time" @change="handleTimeChange">
      </label>
      <div class="row">
        <span id="set-sound">{{ $t('notifications.sound') }}</span>
        <button :class="['switch', { on: settings.sound }]" aria-labelledby="set-sound" :aria-pressed="settings.sound" @click="toggle('sound')">{{ $t(settings.sound ? 'common.on' : 'common.off') }}</button>
      </div>
      <div class="row">
        <span id="set-vibrate">{{ $t('notifications.vibration') }}</span>
        <button :class="['switch', { on: settings.vibrate }]" aria-labelledby="set-vibrate" :aria-pressed="settings.vibrate" @click="toggle('vibrate')">{{ $t(settings.vibrate ? 'common.on' : 'common.off') }}</button>
      </div>

      <p class="note">{{ $t('notifications.note') }}</p>

      <div class="tests">
        <button class="row-btn" @click="testNotification">
          {{ $t('notifications.test') }} <AppIcon name="bell" :size="18" />
        </button>
        <button class="row-btn" :disabled="serverTestRunning" @click="testServerPush">
          {{ $t(serverTestRunning ? 'notifications.sending' : 'notifications.testDaily') }} <AppIcon name="bell" :size="18" />
        </button>
        <p v-if="serverTestResult" :class="serverTestOk ? 'sent-text' : 'error-text'" role="status">{{ serverTestResult }}</p>
      </div>
    </template>
  </section>
</div>
</template>

<script>
import AppIcon from './AppIcon.vue';
import PageHeader from './PageHeader.vue';
import { t } from '../i18n';
import { 
  notificationManager,
  subscribeToPush,
  unsubscribeFromPush,
  updateServerSettings,
  sendServerTestPush
} from '../utils/notifications';

export default {
  name: 'NotificationSettings',
  components: { AppIcon, PageHeader },
  data() {
    return {
      permissionStatus: 'default',
      settings: {
        enabled: true,
        time: '09:00',
        sound: true,
        vibrate: true
      },
      browserWarning: '',
      isIOS: false,
      isStandalone: false,
      serverTestRunning: false,
      serverTestResult: '',
      serverTestOk: false
    };
  },
  methods: {
    detectEnvironment() {
      const ua = navigator.userAgent || '';
      this.isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;

      const standaloneMedia = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
      const standaloneLegacy = 'standalone' in navigator && navigator.standalone;
      this.isStandalone = !!(standaloneMedia || standaloneLegacy);

      if (this.isIOS && !this.isStandalone) {
        this.browserWarning = t('notifications.iosInstall');
      } else {
        this.browserWarning = '';
      }
    },

    async requestPermission() {
      this.detectEnvironment();
      if (this.isIOS && !this.isStandalone) return;

      const granted = await notificationManager.requestPermission();
      await this.updatePermissionStatus();

      if (this.permissionStatus === 'granted') {
        notificationManager.scheduleDailyCheck();
        notificationManager.setupBackgroundSync();
      } else if (this.isIOS && this.permissionStatus === 'denied') {
        this.browserWarning = t('notifications.iosBlocked');
      }
    },

    // On/Off buttons
    toggle(name) {
      this.settings[name] = !this.settings[name];
      if (name === 'enabled') this.handleEnabledChange();
      else this.saveSettings();
    },

    async handleEnabledChange() {
      // Persist the enabled flag
      this.saveSettings();
      if (this.permissionStatus !== 'granted') return;

      if (this.settings.enabled) {
        await subscribeToPush(this.settings.time);
      } else {
        await unsubscribeFromPush();
      }
    },

    async handleTimeChange() {
      // Persist time change
      this.saveSettings();
      if (this.permissionStatus !== 'granted') return;

      if (this.settings.enabled) {
        await updateServerSettings(this.settings.time);
      }
    },
    
    testNotification() {
      notificationManager.testNotification();
    },

    // Sends a real push from the server. If this arrives, daily reminders
    // will too (they come the same way), even with the app closed.
    async testServerPush() {
      this.serverTestRunning = true;
      this.serverTestResult = '';
      const result = await sendServerTestPush();
      this.serverTestRunning = false;
      this.serverTestOk = result.ok;
      this.serverTestResult = result.ok
        ? t('notifications.sent')
        : t('notifications.failed', { error: result.error });
    },
    
    updatePermissionStatus() {
      if ('Notification' in window) {
        this.permissionStatus = Notification.permission;
      }
    },
    
    loadSettings() {
      this.settings = notificationManager.getSettings();
    },
    
    saveSettings() {
      notificationManager.saveSettings(this.settings);
    }
  },
  mounted() {
    this.detectEnvironment();
    this.updatePermissionStatus();
    this.loadSettings();
    console.log('Current notification permission:', this.permissionStatus);
    
    if (this.permissionStatus === 'granted' && this.settings.enabled) {
      notificationManager.scheduleDailyCheck();
      notificationManager.setupBackgroundSync();
    }
  }
};
</script>

<style scoped>
section { padding: 10px 20px 20px; }
.row {
min-height: 60px;
display: flex;
align-items: center;
gap: 10px;
border-bottom: 1px solid var(--line);
}
.row span { flex: 1; font-size: 18px; font-weight: 800; }
.row input {
height: 44px;
padding: 0 14px;
border: 0;
border-radius: 22px;
background: var(--soft);
font-size: 15px;
font-weight: 800;
}
.switch {
width: 72px;
height: 44px;
border: 0;
border-radius: 22px;
background: var(--soft);
font-size: 15px;
font-weight: 800;
}
.switch.on { background: var(--yellow); }

.note { margin: 16px 0; font-size: 15px; color: var(--muted); }
.note.first { font-size: 17px; }
.warning {
margin: 12px 0;
padding: 14px 16px;
border-radius: 12px;
background: var(--pink);
}
.tests {
display: flex;
flex-direction: column;
gap: 10px;
}
.sent-text { font-size: 15px; font-weight: 700; color: var(--blue); }
</style>
