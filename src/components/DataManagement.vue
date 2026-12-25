<template>
<div class="data-management">
  <PageHeader :title="$t('backup.title')" picture="chest" back />

  <section>
    <div>
      <h2>{{ $t('backup.save') }}</h2>
      <p>{{ $t('backup.saveText') }}</p>
      <button class="row-btn blue" @click="exportData">
        {{ $t('backup.export') }} <AppIcon name="file" :size="18" />
      </button>
    </div>

    <div>
      <h2>{{ $t('backup.restore') }}</h2>
      <p>{{ $t('backup.restoreText') }}</p>
      <button class="row-btn" @click="triggerImport">
        {{ $t('backup.import') }} <AppIcon name="next" :size="18" />
      </button>
      <input
        ref="importInput"
        type="file"
        accept=".json"
        class="hidden-file-input"
        @change="importData"
      >
    </div>

    <div>
      <h2>{{ $t('backup.startOver') }}</h2>
      <p>{{ $t('backup.startOverText') }}</p>
      <button class="clear-btn" @click="askingClear = true">{{ $t('backup.clear') }}</button>
    </div>
  </section>

  <BottomSheet v-if="askingClear" :title="$t('backup.askClear')" :closable="false" @close="askingClear = false">
    <div class="clear-question">
      <h1>{{ $t('backup.askClear') }}</h1>
      <p>{{ $t('backup.askClearText') }}</p>
      <button class="main-btn" @click="clearAll">{{ $t('backup.yesClear') }}</button>
      <button class="plain-btn" @click="askingClear = false">{{ $t('common.keep') }}</button>
    </div>
  </BottomSheet>

  <!-- Success/Error Messages -->
  <div v-if="message" :class="['message', messageType]" role="status">{{ message }}</div>
</div>
</template>

<script>
import AppIcon from './AppIcon.vue';
import BottomSheet from './BottomSheet.vue';
import PageHeader from './PageHeader.vue';
import { t } from '../i18n';
import { videoStore } from '../stores/videoStore';
import { videoFileStorage } from '../utils/videoStorage';

export default {
name: 'DataManagement',
components: { AppIcon, BottomSheet, PageHeader },
data() {
  return {
    askingClear: false,
    message: '',
    messageType: '' // 'success' | 'error'
  };
},
methods: {
  // Create a timestamped backup filename
  buildFilename() {
    const d = new Date();
    const pad = function(n) { return String(n).padStart(2, '0'); };
    const name = 'futterwacken-backup-' +
      d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '_' +
      pad(d.getHours()) + '-' + pad(d.getMinutes()) + '-' + pad(d.getSeconds()) + '.json';
    return name;
  },

  // Export only metadata (videos array) as JSON
  exportData() {
    try {
      // Use the store's exporter (returns a JSON string of the videos array)
      const jsonStr = videoStore.exportVideos();
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = this.buildFilename();
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      this.showMessage(t('backup.exported'), 'success');
    } catch (e) {
      console.error('Export failed:', e);
      this.showMessage(t('backup.exportFailed'), 'error');
    }
  },

  triggerImport() {
    if (this.$refs.importInput) {
      this.$refs.importInput.value = '';
      this.$refs.importInput.click();
    }
  },

  async importData(event) {
    try {
      const input = event && event.target ? event.target : null;
      const file = input && input.files && input.files[0] ? input.files[0] : null;
      if (!file) return;

      if (file.type && file.type.indexOf('json') === -1 && file.name.toLowerCase().slice(-5) !== '.json') {
        this.showMessage(t('backup.notJson'), 'error');
        return;
      }

      // Read file content
      const text = await file.text();

      // We support either:
      // 1) A raw array of videos: [ {..video..}, ... ]
      // 2) An object with { videos: [ ... ] } for compatibility
      var parsed;
      try {
        parsed = JSON.parse(text);
      } catch (e) {
        this.showMessage(t('backup.badJson'), 'error');
        return;
      }

      let payloadStr = null;
      if (Array.isArray(parsed)) {
        payloadStr = JSON.stringify(parsed);
      } else if (parsed && Array.isArray(parsed.videos)) {
        payloadStr = JSON.stringify(parsed.videos);
      } else {
        this.showMessage(t('backup.noList'), 'error');
        return;
      }

      // Import into the store (this overwrites current videos with the imported list)
      const ok = videoStore.importVideos(payloadStr);
      if (ok) {
        // Ensure reactive state is up-to-date
        await videoStore.loadVideos();
        // Optionally sync to Service Worker (non-invasive)
        this.maybeSyncServiceWorker();
        this.showMessage(t('backup.restored'), 'success');
      } else {
        this.showMessage(t('backup.importFailed'), 'error');
      }
    } catch (e) {
      console.error('Import error:', e);
      this.showMessage(t('backup.importError'), 'error');
    } finally {
      // Reset file input
      if (this.$refs.importInput) this.$refs.importInput.value = '';
    }
  },

  async clearAll() {
    this.askingClear = false;

    try {
      // Clear metadata
      videoStore.clearAllData();
      await videoStore.loadVideos();

      // Also clear stored video files (IndexedDB) for a true "clear all"
      try {
        await videoFileStorage.clearAllVideos();
      } catch (e) {
        console.log('Clearing video files skipped or failed:', e && e.message);
      }

      // Optionally notify the SW that data is now empty
      this.maybeSyncServiceWorker();

      this.showMessage(t('backup.cleared'), 'success');
    } catch (e) {
      console.error('Clear data failed:', e);
      this.showMessage(t('backup.clearFailed'), 'error');
    }
  },

  showMessage(text, type) {
    this.message = text;
    this.messageType = type;
    const self = this;
    setTimeout(function() {
      self.message = '';
      self.messageType = '';
    }, 3000);
  },

  // Non-invasive helper: if SW is active, send latest videos snapshot
  maybeSyncServiceWorker() {
    try {
      if (!('serviceWorker' in navigator)) return;
      const active = navigator.serviceWorker.controller;
      if (!active) return;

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

      active.postMessage({
        type: 'CACHE_VIDEOS',
        videos: JSON.parse(JSON.stringify(serializable))
      });
    } catch (e) {
      console.log('SW sync skipped:', e && e.message);
    }
  }
}
};
</script>

<style scoped>
section {
padding: 22px 20px 20px;
display: flex;
flex-direction: column;
gap: 26px;
}
h2 { font-size: 24px; }
section p {
margin: 6px 0 14px;
font-size: 17px;
color: var(--muted);
}
.clear-btn {
min-height: 44px;
border: 0;
background: none;
color: var(--red);
font-weight: 800;
text-decoration: underline;
text-underline-offset: 3px;
}

.clear-question h1 { font-size: 25px; }
.clear-question p {
margin: 10px 0 20px;
font-size: 17px;
color: var(--muted);
}
.clear-question .plain-btn { margin-top: 6px; }

.message {
position: fixed;
left: 50%;
bottom: calc(96px + env(safe-area-inset-bottom));
z-index: 999; /* under open windows */
width: max-content;
max-width: calc(100% - 40px);
transform: translateX(-50%);
padding: 12px 22px;
border-radius: 14px;
background: var(--ink);
color: var(--white);
font-weight: 800;
text-align: center;
}
.message.error { background: var(--red); }
</style>
