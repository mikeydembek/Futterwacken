<template>
<!-- Question before deleting -->
<BottomSheet v-if="isOpen && askingDelete" title="Delete this video?" :closable="false" @close="askingDelete = false">
  <div class="delete-question">
    <h1>Delete this video?</h1>
    <p>“{{ storedVideo.title }}” and all its reviews will be gone from this phone.</p>
    <button class="main-btn" @click="deleteVideo">Yes, delete</button>
    <button class="plain-btn" @click="askingDelete = false">Keep it</button>
  </div>
</BottomSheet>

<BottomSheet v-else-if="isOpen && video" :title="video.title" @close="close">
  <p v-if="video.currentReminder && !showOptions" class="review-info">
    <DayTag :day="video.currentReminder.day" />
    {{ video.isFileUpload ? 'Uploaded' : 'Link' }}
  </p>

  <div class="screen">
    <!-- Loading indicator -->
    <p v-if="isLoadingVideo" class="screen-text">Loading video…</p>

    <!-- Video element for uploaded files -->
    <video
      v-else-if="isDirectVideo && !videoError"
      :src="videoSrc"
      controls
      controlsList="nodownload"
      playsinline
      @loadedmetadata="handleVideoLoaded"
      @error="handleVideoError"
    >
      Your browser does not support the video tag.
    </video>

    <!-- YouTube said no: say why and offer YouTube itself -->
    <div v-else-if="youtubeId && youtubeError" class="screen-text" role="alert">
      <p>{{ youtubeError }}</p>
      <div class="screen-buttons">
        <a :href="youtubePage" target="_blank" rel="noopener">Watch on YouTube <AppIcon name="link" :size="18" /></a>
      </div>
    </div>

    <!-- YouTube iframe. YouTube refuses to play without the referrer (error 153). -->
    <iframe
      v-else-if="youtubeId"
      ref="youtubeFrame"
      referrerpolicy="strict-origin-when-cross-origin"
      :src="youtubeEmbedUrl"
      :title="video.title"
      frameborder="0"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      allowfullscreen
    ></iframe>

    <!-- Error state for failed or missing video -->
    <div v-else-if="videoError" class="screen-text">
      <h2>Unable to play video</h2>
      <p>{{ errorMessage }}</p>
      <div class="screen-buttons">
        <button @click="retryLoad">Try again</button>
        <!-- Pick the file again, only for uploaded videos -->
        <button v-if="video.isFileUpload || video.localFile" @click="openFilePicker">Find the file</button>
      </div>
      <input
        ref="filePicker"
        type="file"
        accept="video/*"
        @change="reattachFile"
        class="hidden-file-input"
      >
    </div>

    <!-- External link fallback -->
    <div v-else class="screen-text">
      <p>This video plays on its own website.</p>
      <div class="screen-buttons">
        <a :href="video.url" target="_blank" rel="noopener">Open video <AppIcon name="link" :size="18" /></a>
      </div>
    </div>
  </div>

  <!-- Always there, in case the player above does not work -->
  <p v-if="youtubeId && !youtubeError" class="youtube-link">
    <a :href="youtubePage" target="_blank" rel="noopener">Not playing? Watch on YouTube</a>
  </p>

  <!-- What you can do with this video -->
  <template v-if="showOptions">
    <div class="options">
      <button @click="editVideo"><AppIcon name="edit" /> Edit</button>
      <button class="delete" @click="askingDelete = true"><AppIcon name="trash" /> Delete</button>
      <button @click="toggleStopped">
        <AppIcon :name="stopped ? 'eye' : 'eyeOff'" />
        {{ stopped ? 'Show again' : 'Don’t show again' }}
      </button>
    </div>
    <p class="review-status" role="status">{{ reviewStatus }}</p>
  </template>

  <p v-if="video.notes" class="notes">{{ video.notes }}</p>

  <button v-if="showMarkWatched" class="main-btn mark-watched" @click="markWatchedAndClose">
    <AppIcon name="check" /> Mark as watched
  </button>
</BottomSheet>
</template>

<script>
import AppIcon from './AppIcon.vue';
import BottomSheet from './BottomSheet.vue';
import DayTag from './DayTag.vue';
import { videoFileStorage } from '../utils/videoStorage';
import { videoStore } from '../stores/videoStore';
import { getNextReview, isStopped } from '../utils/schedule';
import {
  describeYouTubeError,
  getYouTubeEmbed,
  getYouTubeId,
  getYouTubePage,
  watchYouTubeErrors
} from '../utils/youtube';

export default {
name: 'VideoPlayer',
components: { AppIcon, BottomSheet, DayTag },
props: {
  video: {
    type: Object,
    default: null
  },
  isOpen: {
    type: Boolean,
    default: false
  },
  // Hide "Mark as Watched" when there is no review to mark (e.g. from the video list)
  showMarkWatched: {
    type: Boolean,
    default: true
  },
  // Show Edit, Delete and "Don't show again" under the video. The video then
  // waits for the user to press play instead of starting by itself.
  showOptions: {
    type: Boolean,
    default: false
  }
},
emits: ['close', 'mark-watched', 'edit'],
data() {
  return {
    askingDelete: false,
    videoError: false,
    errorMessage: '',
    actualVideoUrl: null,
    isLoadingVideo: false,
    retryCount: 0,
    youtubeError: ''
  };
},
computed: {
  // The saved video; the video prop can be a copy that doesn't update
  storedVideo() {
    const id = this.video && this.video.id;
    return videoStore.videos.find(function(v) { return v.id === id; }) || this.video;
  },
  stopped() {
    return !!this.storedVideo && isStopped(this.storedVideo);
  },
  reviewStatus() {
    if (this.stopped) return "This video won't come up for review.";
    const next = this.storedVideo && getNextReview(this.storedVideo);
    if (!next) return '';
    return 'Next review: ' + new Date(next.date).toLocaleDateString('en-GB', {
      day: 'numeric', month: 'long'
    });
  },

  isDirectVideo() {
    if (!this.video) return false;
    if (this.video.isFileUpload) return true;
    if (this.video.localFile) return true;
    if (this.youtubeId) return false;
    
    const videoExtensions = ['.mp4', '.webm', '.ogg', '.ogv', '.mov', '.avi', '.mkv', '.m4v', '.3gp', '.wmv', '.flv'];
    const url = (this.video.url || '').toLowerCase();
    for (var i = 0; i < videoExtensions.length; i++) {
      if (url.indexOf(videoExtensions[i]) !== -1) return true;
    }
    return false;
  },
  
  youtubeId() {
    if (!this.video || this.video.isFileUpload || this.video.localFile) return '';
    return getYouTubeId(this.video.url);
  },
  youtubePage() {
    return getYouTubePage(this.youtubeId);
  },
  youtubeEmbedUrl() {
    return getYouTubeEmbed(this.youtubeId, !this.showOptions);
  },
  
  videoSrc() {
    if (this.actualVideoUrl) {
      return this.actualVideoUrl;
    }
    
    if (this.video && !this.video.isFileUpload && !this.video.localFile) {
      return this.video.url || '';
    }
    
    return '';
  }
},
methods: {
  // Follow the YouTube player that is on screen now, if there is one
  followYouTube() {
    const frame = this.$refs.youtubeFrame;
    if (frame === this.followedFrame) return;
    if (this.stopFollowing) this.stopFollowing();
    this.followedFrame = frame;
    this.stopFollowing = frame
      ? watchYouTubeErrors(frame, (code) => { this.youtubeError = describeYouTubeError(code); })
      : null;
  },

  async loadVideoFile() {
    if (!this.video) {
      this.actualVideoUrl = '';
      return;
    }

    if (!this.video.isFileUpload && !this.video.localFile) {
      this.actualVideoUrl = this.video.url || '';
      return;
    }

    this.isLoadingVideo = true;
    this.videoError = false;
    this.errorMessage = '';
    
    try {
      const storedUrl = await videoFileStorage.getVideoUrl(this.video.id);
      
      if (storedUrl) {
        this.actualVideoUrl = storedUrl;
        this.videoError = false;
      } else {
        // Missing file after restore/import
        this.videoError = true;
        this.errorMessage = 'This uploaded video file is missing on this device. Please locate the original file to reattach it.';
      }
    } catch (error) {
      console.error('Error loading video file:', error);
      this.videoError = true;
      this.errorMessage = 'Failed to load video file. Please try again.';
    } finally {
      this.isLoadingVideo = false;
    }
  },
  
  async retryLoad() {
    this.retryCount++;
    this.videoError = false;
    this.errorMessage = '';
    
    if (this.retryCount > 3) {
      this.errorMessage = 'Maximum retry attempts reached. Please re-upload or reattach the video.';
      this.videoError = true;
      return;
    }
    
    await this.loadVideoFile();
  },

  // NEW: open file picker to reattach missing uploaded file
  openFilePicker() {
    if (this.$refs.filePicker) {
      this.$refs.filePicker.value = '';
      this.$refs.filePicker.click();
    }
  },

  // NEW: save selected file into IndexedDB under the same id, update metadata, then reload
  async reattachFile(e) {
    try {
      const file = e && e.target && e.target.files ? e.target.files[0] : null;
      if (!file || !this.video) return;

      // Store the file in IndexedDB using the existing video id
      await videoFileStorage.saveVideoFile(this.video.id, file);

      // Update metadata for this video in the store
      var v = videoStore.videos.find(function(x) { return x.id === (e && e.target ? (e.target.closest && e.target.closest('[data-id]') ? e.target.closest('[data-id]').dataset.id : null) : null); });
      // Safer: just use this.video.id to find
      for (var i = 0; i < videoStore.videos.length; i++) {
        if (videoStore.videos[i].id === this.video.id) {
          videoStore.videos[i].fileName = file.name;
          videoStore.videos[i].fileSize = file.size;
          videoStore.videos[i].fileType = file.type;
          videoStore.videos[i].isFileUpload = true;
          videoStore.videos[i].localFile = true;
          videoStore.videos[i].hasFile = true;
          break;
        }
      }
      // Persist metadata
      videoStore.saveToStorage && videoStore.saveToStorage();

      // Reload the freshly saved file
      this.videoError = false;
      this.errorMessage = '';
      await this.loadVideoFile();
    } catch (err) {
      console.error('Reattach failed:', err);
      this.errorMessage = 'Could not attach this file. Please try again.';
      this.videoError = true;
    } finally {
      if (this.$refs.filePicker) this.$refs.filePicker.value = '';
    }
  },
  
  close() {
    this.$emit('close');
    
    if (this.actualVideoUrl && this.actualVideoUrl.indexOf('blob:') === 0) {
      URL.revokeObjectURL(this.actualVideoUrl);
    }
    
    this.actualVideoUrl = null;
    this.videoError = false;
    this.errorMessage = '';
    this.retryCount = 0;
    this.askingDelete = false;
  },
  
  editVideo() {
    const video = this.storedVideo;
    this.close();
    this.$emit('edit', video);
  },

  toggleStopped() {
    videoStore.updateVideoFields(this.video.id, { isActive: this.stopped });
  },

  // Delete the whole video (details + any stored file)
  async deleteVideo() {
    const video = this.storedVideo;
    this.close();
    try {
      await videoStore.deleteVideo(video.id);
    } catch (e) {
      console.error('Delete failed:', e);
      alert('Failed to delete this video. Please try again.');
    }
  },

  markWatchedAndClose() {
    this.$emit('mark-watched');
    this.close();
  },
  
  handleVideoLoaded() {
    this.videoError = false;
    this.errorMessage = '';
  },
  
  handleVideoError(e) {
    console.error('Video playback error:', e);
    
    if (this.video && (this.video.isFileUpload || this.video.localFile)) {
      this.errorMessage = 'Unable to play this uploaded file. It may be missing on this device. Please locate the original file and reattach it.';
    } else {
      this.errorMessage = 'Unable to play this video. Please check the URL or try again.';
    }
    
    this.videoError = true;
  }
},
watch: {
  isOpen: {
    async handler(newVal) {
      this.youtubeError = '';
      if (newVal && this.video) {
        await this.loadVideoFile();
      } else {
        if (this.actualVideoUrl && this.actualVideoUrl.indexOf('blob:') === 0) {
          URL.revokeObjectURL(this.actualVideoUrl);
        }
        this.actualVideoUrl = null;
        this.videoError = false;
        this.errorMessage = '';
        this.retryCount = 0;
      }
    },
    immediate: true
  }
},
mounted() {
  this.followYouTube();
},
updated() {
  this.followYouTube();
},
beforeUnmount() {
  if (this.stopFollowing) this.stopFollowing();
  if (this.actualVideoUrl && this.actualVideoUrl.indexOf('blob:') === 0) {
    URL.revokeObjectURL(this.actualVideoUrl);
  }
}
};
</script>

<style scoped>
.review-info {
margin-top: 6px;
display: flex;
align-items: center;
gap: 8px;
font-size: 14px;
font-weight: 700;
color: var(--muted);
}

.screen {
margin-top: 14px;
min-height: 197px;
border-radius: 16px;
overflow: hidden;
display: grid;
place-items: center;
background: var(--ink);
color: var(--white);
}
.screen iframe, .screen video {
display: block;
width: 100%;
border: 0;
}
.screen iframe { aspect-ratio: 16 / 9; }
.screen video { max-height: 52vh; }

.screen-text {
padding: 20px;
text-align: center;
font-size: 16px;
}
.screen-text h2 { margin-bottom: 6px; font-size: 18px; }
.screen-buttons {
margin-top: 14px;
display: flex;
flex-wrap: wrap;
justify-content: center;
gap: 8px;
}
.screen-buttons button, .screen-buttons a {
min-height: 46px;
padding: 0 18px;
border: 0;
border-radius: 23px;
display: inline-flex;
align-items: center;
gap: 8px;
background: var(--white);
color: var(--ink);
font-weight: 800;
text-decoration: none;
}

.youtube-link {
margin-top: 6px;
font-size: 15px;
font-weight: 700;
}
.youtube-link a {
display: inline-block;
padding: 8px 0;
color: var(--blue);
}

.options {
margin-top: 14px;
display: grid;
grid-template-columns: repeat(3, minmax(0, 1fr));
gap: 8px;
}
.options button {
min-height: 84px;
padding: 10px 6px;
border: 0;
border-radius: 12px;
display: flex;
flex-direction: column;
justify-content: center;
align-items: center;
gap: 6px;
background: var(--soft);
font-size: 15px;
line-height: 1.2;
font-weight: 700;
}
.options .delete { color: var(--red); }

.review-status {
margin-top: 14px;
font-size: 15px;
color: var(--muted);
}
.notes {
margin-top: 14px;
font-size: 17px;
line-height: 1.5;
white-space: pre-line;
overflow-wrap: anywhere;
}
.mark-watched { margin-top: 20px; }

.delete-question h1 { font-size: 25px; }
.delete-question p {
margin: 10px 0 20px;
font-size: 17px;
color: var(--muted);
overflow-wrap: anywhere;
}
.delete-question .plain-btn { margin-top: 6px; }
</style>
