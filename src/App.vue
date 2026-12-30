<template>
<WelcomePage v-if="welcoming" @done="welcoming = false" />
<div v-else class="app-shell">
  <main ref="main" class="main-content">
    <Videos v-if="currentView === 'videos'" :start-adding="startAdding" />
    <TodayReminders v-else-if="currentView === 'today'" />
    <Calendar v-else-if="currentView === 'calendar'" />
    <NotificationSettings v-else-if="currentView === 'notifications'" />
    <DataManagement v-else-if="currentView === 'backup'" />
    <AboutSection v-else-if="currentView === 'about'" />
  </main>

  <TabBar :active-tab="currentView" @change-tab="navigate" />

  <SettingsMenu v-if="menuOpen" @close="menuOpen = false" @navigate="navigate" />
</div>
</template>

<script>
// Imports
import TabBar from './components/TabBar.vue';
import SettingsMenu from './components/SettingsMenu.vue';
import WelcomePage from './components/WelcomePage.vue';
import { getLanguage, hasChosenLanguage } from './i18n';
import Videos from './views/Videos.vue';
import TodayReminders from './views/TodayReminders.vue';
import Calendar from './views/Calendar.vue';
import NotificationSettings from './components/NotificationSettings.vue';
import DataManagement from './components/DataManagement.vue';
import AboutSection from './components/AboutSection.vue';
import { notificationManager } from './utils/notifications';
import { videoStore } from './stores/videoStore';

const TABS = ['videos', 'today', 'calendar'];

export default {
name: 'App',
components: {
  TabBar,
  SettingsMenu,
  WelcomePage,
  Videos,
  TodayReminders,
  Calendar,
  NotificationSettings,
  DataManagement,
  AboutSection
},
// Page headers open the menu and go back through this
provide() {
  return {
    app: {
      navigate: this.navigate,
      openMenu: () => { this.menuOpen = true; },
      backToMenu: this.backToMenu
    }
  };
},
data() {
  return {
    welcoming: !hasChosenLanguage(),
    currentView: 'today',
    lastTab: 'today',
    menuOpen: false,
    startAdding: false // open Videos with the "Add a video" page showing
  };
},
computed: {
  languageCode() {
    return getLanguage().code;
  }
},
watch: {
  // Reminders come in the chosen language too
  languageCode() {
    notificationManager.syncTextsToServiceWorker();
    notificationManager.scheduleSyncPushState();
  }
},
methods: {
  navigate(view, options) {
    this.startAdding = !!(options && options.add);
    this.menuOpen = false;
    this.currentView = view;
    if (TABS.indexOf(view) !== -1) this.lastTab = view;
    this.$refs.main.scrollTop = 0;
  },
  // Settings pages go back to the menu, over the tab it was opened from
  backToMenu() {
    this.navigate(this.lastTab);
    this.menuOpen = true;
  },
  async initializeNotifications() {
    if ('Notification' in window && Notification.permission === 'granted') {
      notificationManager.scheduleDailyCheck();
      notificationManager.setupBackgroundSync();
    }
    
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', event => {
        if (event.data && event.data.type === 'check-reminders') {
          notificationManager.checkForNotifications();
        }
      });
    }
  },

  // Push current videos to the SW cache so background checks use fresh data
  async syncVideosToSW() {
    try {
      if (!('serviceWorker' in navigator)) return;
      await navigator.serviceWorker.ready;

      // Prepare a serializable snapshot of videos
      const serializable = (videoStore.videos || []).map(function(v) {
        return {
          id: v.id,
          title: v.title,
          url: v.url || '',
          notes: v.notes || '',
          isFileUpload: v.isFileUpload || false,
          fileName: v.fileName || null,
          fileSize: v.fileSize || null,
          fileType: v.fileType || null,
          dateAdded: v.dateAdded,
          reminders: v.reminders || [],
          completedRepeats: v.completedRepeats || [],
          isActive: (v.isActive !== undefined) ? v.isActive : true
        };
      });

      const active = navigator.serviceWorker.controller;
      if (active) {
        active.postMessage({
          type: 'CACHE_VIDEOS',
          videos: JSON.parse(JSON.stringify(serializable))
        });
      }
    } catch(e) {
      console.log('SW sync skipped:', e && e.message);
    }
  },

  // Run an immediate reminder check and sync when app comes to foreground
  async onForeground() {
    await this.syncVideosToSW();
    notificationManager.syncTextsToServiceWorker();
    notificationManager.syncSettingsToServiceWorker();
    await notificationManager.checkForNotifications();
    notificationManager.syncPushState();
  },

  // Visibility handler to detect returning to app
  handleVisibility() {
    if (document.visibilityState === 'visible') {
      this.onForeground();
    }
  }
},
async mounted() {
  // iOS FIX: Await the loading of videos from storage
  await videoStore.loadVideos();
  
  // Register service worker (will fail on StackBlitz, works in production)
  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
    } catch (error) {
      console.log('Service Worker not available (expected on StackBlitz)');
    }
  }
  
  // Initialize notifications
  this.initializeNotifications();

  // Trigger reminder check and sync on app open
  this.onForeground();

  // Also re-check when returning to app
  window.addEventListener('focus', this.onForeground);
  document.addEventListener('visibilitychange', this.handleVisibility);
},
beforeUnmount() {
  window.removeEventListener('focus', this.onForeground);
  document.removeEventListener('visibilitychange', this.handleVisibility);
}
};
</script>

<style scoped>
.app-shell {
height: 100%;
max-width: var(--page-width);
margin: 0 auto;
display: flex;
flex-direction: column;
padding-top: env(safe-area-inset-top);
background: var(--page);
}
.main-content {
flex: 1;
min-height: 0;
overflow-x: hidden;
overflow-y: auto;
scrollbar-width: none;
}
.main-content::-webkit-scrollbar { display: none; }
</style>
