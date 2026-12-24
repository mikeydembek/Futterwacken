<template>
<!-- Template remains exactly the same as before -->
<div class="add-view">
  <!-- This wrapper is now centered vertically -->
  <div class="content-wrapper">
    <!-- Actions -->
    <div class="actions">
      <!-- Add Video URL (blue) -->
      <button class="action-card url" @click="openUrlModal" aria-label="Add video from URL">
        <div class="label-group">
          <div class="action-title">Add Video URL</div>
        </div>
      </button>

      <!-- Pick from Device (dark) -->
      <button class="action-card device" @click="openFileModal" aria-label="Upload video from device">
        <div class="label-group">
          <div class="action-title">Pick from Device</div>
        </div>
      </button>
    </div>

    <!-- All videos -->
    <div class="library-section">
      <div class="separator"></div>

      <div class="library-header">
        <div class="library-title">All Videos</div>
        <div class="library-count">{{ filteredVideos.length }}<template v-if="searchQuery"> of {{ allVideos.length }}</template></div>
      </div>

      <!-- Search -->
      <div class="search-box">
        <svg class="search-icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input
          class="search-input"
          type="search"
          v-model="searchQuery"
          placeholder="Search videos"
          aria-label="Search videos"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="off"
          spellcheck="false"
        />
        <button v-if="searchQuery" class="search-clear" @click="searchQuery = ''" aria-label="Clear search">✕</button>
      </div>

      <div v-if="allVideos.length === 0" class="library-empty">
        No videos yet. Add one above.
      </div>
      <div v-else-if="filteredVideos.length === 0" class="library-empty">
        No videos match "{{ searchQuery }}"
      </div>

      <div v-else class="video-list">
        <VideoButton v-for="v in filteredVideos" :key="v.id" :video="v" @open="openPlayer(v)" />
      </div>
    </div>
  </div>

  <!-- Edit Modal -->
  <div v-if="showEditModal" class="modal-overlay" @click="closeEdit">
    <div class="modal-content" @click.stop>
      <div class="modal-header">
        <h2 class="modal-title">Edit Video</h2>
        <button class="modal-close" @click="closeEdit" aria-label="Close">✕</button>
      </div>

      <div class="modal-body">
        <div class="form-row">
          <label class="label" for="lib-edit-title">Title</label>
          <input
            id="lib-edit-title"
            class="input"
            type="text"
            v-model="editDraftTitle"
            maxlength="100"
            placeholder="Video title"
          />
        </div>

        <div v-if="editingVideo && !editingVideo.isFileUpload" class="form-row">
          <label class="label" for="lib-edit-url">Video URL</label>
          <input
            id="lib-edit-url"
            class="input"
            type="url"
            v-model="editDraftUrl"
            placeholder="https://youtube.com/watch?v=..."
          />
        </div>

        <div class="form-row">
          <label class="label" for="lib-edit-notes">Notes</label>
          <textarea
            id="lib-edit-notes"
            class="input textarea"
            rows="4"
            v-model="editDraftNotes"
            maxlength="500"
            placeholder="Add short notes..."
          />
        </div>
      </div>

      <div class="modal-actions">
        <button class="btn btn-secondary w-full" @click="closeEdit">Cancel</button>
        <button class="btn btn-primary w-full" :disabled="!canSaveEdit" @click="saveEdit">Save</button>
      </div>
    </div>
  </div>

  <!-- Video Player -->
  <VideoPlayer
    :video="playingVideo"
    :is-open="isPlayerOpen"
    :show-mark-watched="false"
    show-options
    @close="closePlayer"
    @edit="openEdit"
  />

  <!-- Modal -->
  <div v-if="showModal" class="modal-overlay" @click="closeModal">
    <div class="modal-content" @click.stop>
      <div class="modal-header">
        <h2 class="modal-title">{{ modalMode === 'url' ? 'Add from URL' : 'Upload from Device' }}</h2>
        <button class="modal-close" @click="closeModal" aria-label="Close">✕</button>
      </div>

      <div class="modal-body">
        <!-- Title -->
        <div class="form-row">
          <label class="label">Title</label>
          <input
            class="input"
            type="text"
            v-model="videoTitle"
            placeholder="Video title"
            maxlength="100"
          />
        </div>

        <!-- URL -->
        <div v-if="modalMode === 'url'" class="form-row">
          <label class="label">Video URL</label>
          <input
            class="input"
            type="url"
            v-model="videoUrl"
            placeholder="https://youtube.com/watch?v=..."
          />
        </div>

        <!-- File picker -->
        <div v-if="modalMode === 'file'" class="form-row">
          <label class="label">Select a file</label>
          <div class="file-row">
            <button class="btn btn-secondary" @click="triggerFileInput">Choose Video</button>
            <span class="file-name" v-if="selectedFile">{{ selectedFile.name }}</span>
          </div>
          <input
            ref="fileInput"
            class="hidden-file-input"
            type="file"
            accept="video/*"
            @change="handleFileSelect"
          />
        </div>

        <!-- Notes -->
        <div class="form-row">
          <label class="label">Notes (optional)</label>
          <textarea
            class="input textarea"
            rows="3"
            v-model="videoNotes"
            placeholder="Add short notes..."
            maxlength="500"
          />
        </div>

        <!-- Error -->
        <div v-if="errorMessage" class="error">{{ errorMessage }}</div>
      </div>

      <div class="modal-actions">
        <button class="btn btn-secondary w-full" @click="closeModal">Cancel</button>
        <button class="btn btn-primary w-full" :disabled="!canSave" @click="saveVideo">Save</button>
      </div>
    </div>
  </div>

  <!-- Success Toast -->
  <div v-if="successMessage" class="success-toast">Saved!</div>
</div>
</template>

<script>
import { videoStore } from '../stores/videoStore';
import { videoFileStorage } from '../utils/videoStorage';
import VideoButton from '../components/VideoButton.vue';
import VideoPlayer from '../components/VideoPlayer.vue';

export default {
name: 'AddVideo',
components: { VideoButton, VideoPlayer },
data() {
  return {
    // modal
    showModal: false,
    modalMode: 'url', // 'url' | 'file'

    // form
    videoTitle: '',
    videoUrl: '',
    videoNotes: '',
    selectedFile: null,

    // ui
    errorMessage: '',
    successMessage: '',

    // library list
    searchQuery: '',

    // edit modal
    showEditModal: false,
    editingVideo: null,
    editDraftTitle: '',
    editDraftUrl: '',
    editDraftNotes: '',

    // player
    playingVideo: null,
    isPlayerOpen: false
  };
},
computed: {
  canSave() {
    if (!this.videoTitle.trim()) return false;
    if (this.modalMode === 'url') return !!this.videoUrl.trim();
    return !!this.selectedFile;
  },
  // Every video, newest first
  allVideos() {
    return (videoStore.videos || []).slice().sort(function(a, b) {
      return new Date(b.dateAdded || 0) - new Date(a.dateAdded || 0);
    });
  },
  // Videos matching the search (title or notes, any order of words)
  filteredVideos() {
    const words = this.searchQuery.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return this.allVideos;
    return this.allVideos.filter(function(v) {
      const text = ((v.title || '') + ' ' + (v.notes || '')).toLowerCase();
      return words.every(function(w) { return text.indexOf(w) !== -1; });
    });
  },
  canSaveEdit() {
    if (!this.editDraftTitle.trim()) return false;
    if (this.editingVideo && !this.editingVideo.isFileUpload) return !!this.editDraftUrl.trim();
    return true;
  }
},
methods: {
  openUrlModal() {
    this.resetForm();
    this.modalMode = 'url';
    this.showModal = true;
  },
  openFileModal() {
    this.resetForm();
    this.modalMode = 'file';
    this.showModal = true;
  },
  closeModal() {
    this.showModal = false;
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
      const id = Date.now().toString();

      const videoData = {
        id,
        title: this.videoTitle.trim(),
        url: this.modalMode === 'url' ? this.videoUrl.trim() : '',
        notes: this.videoNotes.trim(),
        isFileUpload: this.modalMode === 'file',
        fileName: this.selectedFile ? this.selectedFile.name : null,
        fileSize: this.selectedFile ? this.selectedFile.size : null,
        fileType: this.selectedFile ? this.selectedFile.type : null,
        dateAdded: new Date().toISOString(),
        hasFile: this.modalMode === 'file' // Add this flag
      };

      // If it's a file upload, save the file to IndexedDB first
      if (this.selectedFile) {
        await videoFileStorage.saveVideoFile(id, this.selectedFile);
        // Don't store blob URL in the metadata - it will be created on demand
        videoData.localFile = true;
      }

      // Add video to store (without blob URL)
      await videoStore.addVideo(videoData);

      this.successMessage = 'Saved!';
      this.resetForm();
      this.showModal = false;
      setTimeout(() => (this.successMessage = ''), 1200);
    } catch (e) {
      console.error('Error saving video:', e);
      this.errorMessage = 'Failed to save video: ' + e.message;
    }
  },
  resetForm() {
    this.videoTitle = '';
    this.videoUrl = '';
    this.videoNotes = '';
    this.selectedFile = null;
    if (this.$refs.fileInput) this.$refs.fileInput.value = '';
  },
  // Player
  openPlayer(v) {
    this.playingVideo = v;
    this.isPlayerOpen = true;
  },
  closePlayer() {
    this.isPlayerOpen = false;
    this.playingVideo = null;
  },

  // Edit
  openEdit(v) {
    this.editingVideo = v;
    this.editDraftTitle = v.title || '';
    this.editDraftUrl = v.url || '';
    this.editDraftNotes = v.notes || '';
    this.showEditModal = true;
  },
  closeEdit() {
    this.showEditModal = false;
    this.editingVideo = null;
    this.editDraftTitle = '';
    this.editDraftUrl = '';
    this.editDraftNotes = '';
  },
  saveEdit() {
    if (!this.canSaveEdit || !this.editingVideo) return;
    const fields = {
      title: this.editDraftTitle.trim(),
      notes: this.editDraftNotes.trim()
    };
    if (!this.editingVideo.isFileUpload) fields.url = this.editDraftUrl.trim();
    const ok = videoStore.updateVideoFields(this.editingVideo.id, fields);
    if (!ok) {
      alert('Could not update this video. Please try again.');
      return;
    }
    this.closeEdit();
  }
}
};
</script>

<style scoped>
/* All styles remain exactly the same */
.add-view {
height: 100%;
overflow-y: auto;
padding-bottom: 80px;
padding-inline: var(--space-md);
padding-top: var(--space-md);
background: #1F2937;
display: flex;
justify-content: center;
align-items: flex-start;
}

.content-wrapper {
width: 100%;
max-width: 500px;
}

.actions {
display: flex;
flex-direction: column;
gap: var(--space-md);
margin-bottom: var(--space-lg);
}

.action-card {
width: 100%;
border-radius: 48px;
border: 1px solid var(--bg-tertiary);
display: grid;
grid-template-columns: 1fr;
justify-items: center;
align-items: center;
gap: var(--space-md);
padding: 16px;
text-align: left;
transition: transform .1s ease, border-color .15s ease, background .15s ease, box-shadow .15s ease;
cursor: pointer;
box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3), 0 4px 6px -4px rgba(0, 0, 0, 0.2);
}

.action-card:active { transform: scale(0.98); }

.action-card.url {
background: var(--accent-primary);
border: 1px solid var(--accent-primary);
color: #fff;
}

.action-card.device {
background: var(--bg-secondary);
color: var(--text-primary);
}

.label-group {
display: flex;
flex-direction: column;
align-items: center;
gap: 2px;
}

.action-title {
font-size: 16px;
font-weight: 600;
text-align: center;
}

.library-section {
margin-top: var(--space-sm);
}

.separator {
width: 100%;
height: 1px;
background: #6B7280;
margin-block: var(--space-lg);
}

.library-header {
display: flex;
justify-content: space-between;
align-items: baseline;
margin-bottom: var(--space-sm);
}

.library-title {
font-size: 14px;
font-weight: 600;
color: #ffffff;
}

.library-count {
font-size: 12px;
color: var(--text-secondary);
}

.search-box {
position: relative;
display: flex;
align-items: center;
margin-bottom: var(--space-md);
}

.search-icon {
position: absolute;
left: 14px;
width: 18px;
height: 18px;
fill: none;
stroke: var(--text-secondary);
stroke-width: 2;
stroke-linecap: round;
pointer-events: none;
}

.search-input {
width: 100%;
height: 44px;
border-radius: var(--radius-full);
background: var(--bg-tertiary);
border: 1px solid transparent;
color: var(--text-primary);
padding: 0 40px 0 40px;
font-size: 16px; /* 16px stops iPhone from zooming in */
-webkit-appearance: none;
appearance: none;
}

.search-input::-webkit-search-cancel-button { display: none; }

.search-input:focus {
border-color: var(--accent-primary);
outline: none;
}

.search-clear {
position: absolute;
right: 6px;
width: 32px;
height: 32px;
border-radius: 9999px;
border: none;
background: transparent;
color: var(--text-secondary);
cursor: pointer;
display: grid;
place-items: center;
}

.library-empty {
text-align: center;
font-size: 14px;
color: var(--text-secondary);
padding: var(--space-lg) 0;
}

.video-list {
display: flex;
flex-direction: column;
gap: var(--space-sm);
}

.modal-overlay {
position: fixed; 
inset: 0;
background: rgba(0,0,0,0.75);
display: grid; 
place-items: center;
z-index: 1000;
padding: var(--space-md);
}

.modal-content {
width: 100%; 
max-width: 520px;
border-radius: 32px;
border: 1px solid var(--bg-tertiary);
background: var(--bg-secondary);
padding: var(--space-md);
}

.modal-header {
display: grid;
grid-template-columns: 1fr auto;
align-items: center;
}

.modal-title {
text-align: center;
font-size: 16px;
font-weight: 600;
color: var(--text-primary);
}

.modal-close {
width: 36px; 
height: 36px;
border-radius: 9999px;
background: var(--bg-tertiary);
border: none; 
color: var(--text-primary);
display: grid; 
place-items: center;
cursor: pointer;
}

.modal-body {
margin-top: var(--space-md);
display: flex; 
flex-direction: column;
gap: var(--space-md);
}

.form-row { 
display: flex; 
flex-direction: column; 
gap: 6px; 
}

.label { 
font-size: 12px; 
color: var(--text-secondary); 
}

.input {
width: 100%;
height: 44px;
border-radius: var(--radius-full);
background: var(--bg-tertiary);
border: 1px solid transparent;
color: var(--text-primary);
padding: 0 var(--space-md);
font-size: 14px;
}

.input:focus { 
border-color: var(--accent-primary); 
outline: none; 
}

.textarea {
height: auto;
padding-top: var(--space-sm);
padding-bottom: var(--space-sm);
border-radius: 16px;
resize: vertical;
}

.file-row { 
display: flex; 
align-items: center; 
gap: var(--space-sm); 
}

.file-name { 
font-size: 12px; 
color: var(--text-secondary); 
}

.modal-actions {
margin-top: var(--space-md);
display: grid; 
grid-template-columns: 1fr 1fr; 
gap: var(--space-sm);
}

.w-full { width: 100%; }

.error {
background: rgba(244,67,54,0.12);
border: 1px solid var(--accent-danger);
color: var(--accent-danger);
padding: 8px 10px;
border-radius: 12px;
font-size: 12px;
}

.success-toast {
position: fixed;
bottom: 100px; 
left: 50%;
transform: translateX(-50%);
padding: var(--space-sm) var(--space-md);
background: var(--bg-secondary);
border: 1px solid var(--accent-success);
color: var(--accent-success);
border-radius: 16px;
z-index: 1001;
}

.hidden-file-input { 
position: absolute; 
left: -9999px; 
opacity: 0; 
}
</style>