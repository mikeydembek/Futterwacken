<template>
<div class="notification-settings">
  <h3 class="settings-title">Notification Settings</h3>
  
  <div class="settings-card">
    <div class="setting-row">
      <span>Notification Status</span>
      <span :class="['status', permissionStatus]">
        {{ permissionStatusText }}
      </span>
    </div>
    
    <div v-if="browserWarning" class="browser-warning">
      <p>{{ browserWarning }}</p>
    </div>
    
    <button 
      v-if="permissionStatus === 'default'"
      @click="requestPermission"
      class="btn btn-primary"
    >
      Enable Notifications
    </button>
    
    <div v-else-if="permissionStatus === 'denied'" class="permission-denied">
      <p>Notifications are blocked</p>
      <p class="text-muted">To enable them, check your browser or system settings.</p>
    </div>
    
    <template v-else-if="permissionStatus === 'granted'">
      <button 
        @click="testNotification"
        class="btn btn-secondary"
      >
        Send Test Notification
      </button>
      <button 
        @click="testServerPush"
        :disabled="serverTestRunning"
        class="btn btn-secondary"
      >
        {{ serverTestRunning ? 'Sending…' : 'Test Reminder From Server' }}
      </button>
      <p v-if="serverTestResult" :class="['server-test-result', serverTestOk ? 'ok' : 'error']">
        {{ serverTestResult }}
      </p>
    </template>
  </div>

  <div v-if="permissionStatus === 'granted'" class="settings-card">
    <label class="setting-row toggle">
      <span>Daily Reminders</span>
      <input 
        type="checkbox" 
        v-model="settings.enabled"
        @change="handleEnabledChange"
      />
    </label>

    <label class="setting-row">
      <span>Reminder Time</span>
      <input 
        type="time" 
        v-model="settings.time"
        @change="handleTimeChange"
        class="time-input"
      />
    </label>

    <label class="setting-row toggle">
      <span>Sound</span>
      <input 
        type="checkbox" 
        v-model="settings.sound"
        @change="saveSettings"
      />
    </label>

    <label class="setting-row toggle">
      <span>Vibration</span>
      <input 
        type="checkbox" 
        v-model="settings.vibrate"
        @change="saveSettings"
      />
    </label>
  </div>

  <div class="settings-card">
    <h5>How it Works</h5>
    <p class="text-muted">You'll get a reminder at {{ settings.time || '9:00 AM' }} when you have videos to review. This works even when the app is closed (on supported devices).</p>
  </div>
</div>
</template>

<script>
import { 
  notificationManager,
  subscribeToPush,
  unsubscribeFromPush,
  updateServerSettings,
  sendServerTestPush
} from '../utils/notifications';

export default {
  name: 'NotificationSettings',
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
  computed: {
    permissionStatusText() {
      const statusMap = {
        granted: '✅ Enabled',
        denied: '❌ Blocked',
        default: '⏸️ Not Set'
      };
      return statusMap[this.permissionStatus] || 'Unknown';
    }
  },
  methods: {
    detectEnvironment() {
      const ua = navigator.userAgent || '';
      this.isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;

      const standaloneMedia = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
      const standaloneLegacy = 'standalone' in navigator && navigator.standalone;
      this.isStandalone = !!(standaloneMedia || standaloneLegacy);

      if (this.isIOS && !this.isStandalone) {
        this.browserWarning = 'On iPhone/iPad, notifications only work after you install the app to your Home Screen and open it from there. In Safari: Share → Add to Home Screen, then open the app and try again.';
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
        this.browserWarning = 'Notifications are blocked. On iOS, open Settings → Notifications → Futterwacken and enable “Allow Notifications”, then reopen the app and try again.';
      }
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
        ? 'Sent. It should appear in a few seconds. Try it with the app closed too.'
        : 'Failed: ' + result.error;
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
/* unchanged */
.notification-settings { padding: var(--space-md); }
.settings-title { font-size: 16px; font-weight: 600; text-align: center; margin-bottom: var(--space-lg); color: var(--text-secondary); }
.settings-card { background: var(--bg-secondary); border: 1px solid var(--bg-tertiary); border-radius: 48px; padding: var(--space-md); margin-bottom: var(--space-md); box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3), 0 4px 6px -4px rgba(0, 0, 0, 0.2); }
.settings-card h5 { text-align: center; margin-bottom: var(--space-sm); color: var(--accent-primary); font-weight: 600; }
.settings-card p.text-muted { text-align: center; font-size: 14px; color: var(--text-secondary); }
.setting-row { display: flex; justify-content: space-between; align-items: center; padding: var(--space-sm) 0; }
.setting-row.toggle { cursor: pointer; }
.status { font-size: 14px; font-weight: 600; }
.status.granted { color: var(--accent-success); }
.status.denied { color: var(--accent-danger); }
.status.default { color: var(--accent-warning); }
.browser-warning { margin: var(--space-md) 0; padding: var(--space-sm); background: rgba(255, 152, 0, 0.1); border: 1px solid var(--accent-warning); border-radius: var(--radius-md); color: var(--accent-warning); font-size: 14px; }
.permission-denied { margin-top: var(--space-md); padding: var(--space-md); background: rgba(244, 67, 54, 0.1); border-radius: var(--radius-md); }
.permission-denied p { text-align: center; margin-bottom: 0; }
.permission-denied p:first-child { margin-bottom: var(--space-sm); font-weight: 600; color: var(--accent-danger); }
.time-input { background: var(--bg-tertiary); border: 1px solid var(--bg-tertiary); border-radius: var(--radius-md); color: var(--text-primary); padding: var(--space-xs) var(--space-sm); }
input[type="checkbox"] { width: 48px; height: 24px; position: relative; appearance: none; background: var(--bg-tertiary); border-radius: 12px; cursor: pointer; transition: background 0.3s; }
input[type="checkbox"]:checked { background: var(--accent-primary); }
input[type="checkbox"]::after { content: ''; position: absolute; width: 20px; height: 20px; border-radius: 50%; background: white; top: 2px; left: 2px; transition: transform 0.3s; }
input[type="checkbox"]:checked::after { transform: translateX(24px); }
.btn { width: 100%; margin-top: var(--space-md); }
.server-test-result { margin-top: var(--space-sm); text-align: center; font-size: 14px; }
.server-test-result.ok { color: var(--accent-success); }
.server-test-result.error { color: var(--accent-danger); }
</style>