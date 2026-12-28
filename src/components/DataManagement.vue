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
      <template v-if="lastCopy">
        <p>{{ $t('backup.lastText', { date: lastCopyDate, n: lastCopy.videos.length }) }}</p>
        <button class="row-btn blue last-copy" @click="askRestoreLast">
          {{ $t('backup.useLast') }} <AppIcon name="next" :size="18" />
        </button>
      </template>
      <p>{{ $t('backup.restoreText') }}</p>
      <button class="row-btn" @click="triggerImport">
        {{ $t('backup.import') }} <AppIcon name="next" :size="18" />
      </button>
      <p class="find-file">{{ $t('backup.findFile') }} <b>{{ lastCopy ? lastCopy.name : 'futterwacken-backup' }}</b></p>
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
      <p>{{ $t('backup.askClearText') }} <template v-if="lastCopy">{{ $t('backup.copyStays') }}</template></p>
      <button class="main-btn" @click="clearAll">{{ $t('backup.yesClear') }}</button>
      <button class="plain-btn" @click="askingClear = false">{{ $t('common.keep') }}</button>
    </div>
  </BottomSheet>

  <BottomSheet v-if="askingRestore" :title="$t('backup.askRestore')" :closable="false" @close="askingRestore = false">
    <div class="clear-question">
      <h1>{{ $t('backup.askRestore') }}</h1>
      <p>{{ $t('backup.askRestoreText') }}</p>
      <button class="main-btn" @click="restoreLast">{{ $t('backup.yesRestore') }}</button>
      <button class="plain-btn" @click="askingRestore = false">{{ $t('backup.noRestore') }}</button>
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
import { formatDate, t } from '../i18n';
import { videoStore } from '../stores/videoStore';
import { getLastCopy, rememberCopy } from '../utils/lastCopy';
import { videoFileStorage } from '../utils/videoStorage';

export default {
name: 'DataManagement',
components: { AppIcon, BottomSheet, PageHeader },
data() {
  return {
    askingClear: false,
    askingRestore: false,
    lastCopy: getLastCopy(),
    message: '',
    messageType: '' // 'success' | 'error'
  };
},
computed: {
  lastCopyDate() {
    return formatDate(this.lastCopy.date, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  }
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
      const filename = this.buildFilename();
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      this.remember(filename, new Date(), JSON.parse(jsonStr));
      this.showMessage(t('backup.exported'), 'success');
    } catch (e) {
      console.error('Export failed:', e);
      this.showMessage(t('backup.exportFailed'), 'error');
    }
  },

  remember(name, date, videos) {
    rememberCopy(name, date, videos);
    this.lastCopy = getLastCopy();
  },

  async triggerImport() {
    // Newer browsers can open the file window in Downloads, where exports go
    if (window.showOpenFilePicker) {
      try {
        const handles = await window.showOpenFilePicker({
          startIn: 'downloads',
          types: [{ accept: { 'application/json': ['.json'] } }]
        });
        await this.importFile(await handles[0].getFile());
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return; // closed without choosing
        console.log('File window failed, using the plain one:', e && e.message);
      }
    }
    if (this.$refs.importInput) {
      this.$refs.importInput.value = '';
      this.$refs.importInput.click();
    }
  },

  async importData(event) {
    const file = event.target.files[0];
    if (file) await this.importFile(file);
    // So that the same file can be chosen again
    if (this.$refs.importInput) this.$refs.importInput.value = '';
  },

  askRestoreLast() {
    // With no videos there is nothing to replace, so no question
    if (videoStore.videos.length) this.askingRestore = true;
    else this.restoreLast();
  },

  async restoreLast() {
    this.askingRestore = false;
    await this.restoreVideos(this.lastCopy.videos);
  },

  // Replaces the current videos with these
  async restoreVideos(videos) {
    const ok = videoStore.importVideos(JSON.stringify(videos));
    if (ok) {
      // Ensure reactive state is up-to-date
      await videoStore.loadVideos();
      // Optionally sync to Service Worker (non-invasive)
      this.maybeSyncServiceWorker();
      this.showMessage(t('backup.restored'), 'success');
    } else {
      this.showMessage(t('backup.importFailed'), 'error');
    }
    return ok;
  },

  async importFile(file) {
    try {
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

      const videos = Array.isArray(parsed) ? parsed : parsed && parsed.videos;
      if (!Array.isArray(videos)) {
        this.showMessage(t('backup.noList'), 'error');
        return;
      }

      if (await this.restoreVideos(videos)) {
        this.remember(file.name, new Date(file.lastModified), videos);
      }
    } catch (e) {
      console.error('Import error:', e);
      this.showMessage(t('backup.importError'), 'error');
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
.last-copy { margin-bottom: 22px; }
section .find-file {
margin: 10px 0 0;
font-size: 15px;
overflow-wrap: anywhere;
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
