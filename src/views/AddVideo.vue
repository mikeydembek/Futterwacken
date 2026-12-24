<template>
<div class="add-page" role="dialog" aria-modal="true" aria-label="Add a video">
  <div class="add-scroll">
    <div class="picture">
      <img :src="picture" alt="An open book, an ink bottle and a green feather pen">
      <button class="round-btn" aria-label="Back" @click="$emit('close')">
        <AppIcon name="back" />
      </button>
    </div>

    <form id="add-video-form" class="form" novalidate @submit.prevent="saveVideo">
      <h1>Add a video</h1>

      <div class="modes">
        <button type="button" :class="{ on: mode === 'link' }" :aria-pressed="mode === 'link'" @click="setMode('link')">Video link</button>
        <button type="button" :class="{ on: mode === 'file' }" :aria-pressed="mode === 'file'" @click="setMode('file')">From device</button>
      </div>

      <label v-if="mode === 'link'" class="field">
        Link
        <input type="url" v-model="videoUrl" placeholder="Paste a YouTube or video link">
      </label>

      <div v-else class="field">
        File
        <button type="button" class="row-btn" @click="triggerFileInput">
          <span class="file-name">{{ selectedFile ? selectedFile.name : 'Choose a video' }}</span>
          <AppIcon name="file" :size="18" />
        </button>
        <input
          ref="fileInput"
          class="hidden-file-input"
          type="file"
          accept="video/*"
          @change="handleFileSelect"
        >
      </div>

      <label class="field">
        Title
        <input type="text" v-model="videoTitle" placeholder="What will you learn?" maxlength="100">
      </label>

      <label class="field">
        Notes (optional)
        <textarea v-model="videoNotes" placeholder="What to watch for" maxlength="500"></textarea>
      </label>

      <p v-if="errorMessage" class="error-text" role="alert">{{ errorMessage }}</p>
    </form>
  </div>

  <div class="save-bar">
    <button type="submit" form="add-video-form" class="main-btn" :disabled="!canSave || saving">
      {{ saving ? 'Saving…' : 'Save video' }}
    </button>
  </div>
</div>
</template>

<script>
import AppIcon from '../components/AppIcon.vue';
import picture from '../assets/look/book.jpg';
import { videoStore } from '../stores/videoStore';
import { videoFileStorage } from '../utils/videoStorage';

export default {
name: 'AddVideo',
components: { AppIcon },
emits: ['close', 'saved'],
data() {
  return {
    picture,
    mode: 'link', // 'link' | 'file'

    // form
    videoTitle: '',
    videoUrl: '',
    videoNotes: '',
    selectedFile: null,

    // ui
    errorMessage: '',
    saving: false
  };
},
computed: {
  canSave() {
    if (!this.videoTitle.trim()) return false;
    if (this.mode === 'link') return !!this.videoUrl.trim();
    return !!this.selectedFile;
  }
},
methods: {
  setMode(mode) {
    this.mode = mode;
    this.errorMessage = '';
  },
  triggerFileInput() {
    this.$refs.fileInput && this.$refs.fileInput.click();
  },
  handleFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;
    // basic checks
    const max = 500 * 1024 * 1024;
    if (file.size > max) {
      this.errorMessage = 'File too large (max 500MB)';
      return;
    }
    if (!file.type.startsWith('video/')) {
      this.errorMessage = 'Please select a video file';
      return;
    }
    this.selectedFile = file;
    this.errorMessage = '';
    if (!this.videoTitle.trim()) {
      // iOS FIX - Replacing the regex with simple string manipulation
      const lastDot = file.name.lastIndexOf('.');
      const nameWithoutExt = (lastDot === -1) ? file.name : file.name.substring(0, lastDot);
      this.videoTitle = nameWithoutExt;
    }
  },
  async saveVideo() {
    try {
      this.errorMessage = '';
      this.saving = true;
      const id = Date.now().toString();

      // A file picked before switching back to "Video link" is not part of the video
      const file = this.mode === 'file' ? this.selectedFile : null;

      const videoData = {
        id,
        title: this.videoTitle.trim(),
        url: this.mode === 'link' ? this.videoUrl.trim() : '',
        notes: this.videoNotes.trim(),
        isFileUpload: this.mode === 'file',
        fileName: file ? file.name : null,
        fileSize: file ? file.size : null,
        fileType: file ? file.type : null,
        dateAdded: new Date().toISOString(),
        hasFile: this.mode === 'file' // Add this flag
      };

      // If it's a file upload, save the file to IndexedDB first
      if (this.mode === 'file') {
        await videoFileStorage.saveVideoFile(id, this.selectedFile);
        // Don't store blob URL in the metadata - it will be created on demand
        videoData.localFile = true;
      }

      // Add video to store (without blob URL)
      await videoStore.addVideo(videoData);

      this.$emit('saved');
    } catch (e) {
      console.error('Error saving video:', e);
      this.errorMessage = 'Failed to save video: ' + e.message;
    } finally {
      this.saving = false;
    }
  }
}
};
</script>

<style scoped>
.add-page {
position: fixed;
inset: 0;
z-index: 1000;
max-width: var(--page-width);
margin: 0 auto;
padding-top: env(safe-area-inset-top);
display: flex;
flex-direction: column;
background: var(--page);
}
.add-scroll {
flex: 1;
min-height: 0;
overflow-y: auto;
}
.picture { position: relative; height: 210px; }
.picture img {
display: block;
width: 100%;
height: 100%;
object-fit: cover;
}
.picture .round-btn { position: absolute; left: 16px; top: 14px; }

.form {
padding: 18px 20px 20px;
display: flex;
flex-direction: column;
gap: 14px;
}
.form h1 {
font-size: 32px;
line-height: 1.1;
letter-spacing: -.01em;
}
.modes {
display: grid;
grid-template-columns: repeat(2, minmax(0, 1fr));
gap: 8px;
}
.modes button {
height: 46px;
border: 0;
border-radius: 12px;
background: var(--soft);
font-size: 16px;
font-weight: 700;
}
.modes button.on { background: var(--ink); color: var(--white); }
.file-name { min-width: 0; overflow-wrap: anywhere; }

.save-bar {
padding: 12px 20px calc(18px + env(safe-area-inset-bottom));
background: var(--white);
border-top: 1px solid var(--line);
}
</style>
