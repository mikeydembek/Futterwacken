<template>
<div class="videos-view">
  <PageHeader title="Videos" :subtitle="countText" picture="reel" />

  <div class="library">
    <button class="main-btn" @click="adding = true">
      <AppIcon name="plus" /> Add a video
    </button>

    <div class="search-box">
      <AppIcon name="search" />
      <input
        type="search"
        v-model="searchQuery"
        placeholder="Search"
        aria-label="Search videos"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
      >
      <button v-if="searchQuery" aria-label="Clear search" @click="searchQuery = ''">
        <AppIcon name="close" />
      </button>
    </div>

    <div class="video-list">
      <VideoButton v-for="v in filteredVideos" :key="v.id" :video="v" @open="openPlayer(v)" />
    </div>

    <p v-if="allVideos.length === 0" class="note">No videos yet. Add your first one above.</p>
    <p v-else-if="filteredVideos.length === 0" class="note">No videos match your search.</p>
  </div>

  <AddVideo v-if="adding" @close="adding = false" @saved="onSaved" />
  <EditVideo v-if="editingVideo" :video="editingVideo" @close="editingVideo = null" />

  <!-- Video Player -->
  <VideoPlayer
    :video="playingVideo"
    :is-open="isPlayerOpen"
    :show-mark-watched="false"
    show-options
    @close="closePlayer"
    @edit="editingVideo = $event"
  />

  <div v-if="justSaved" class="toast" role="status">Saved!</div>
</div>
</template>

<script>
import { videoStore } from '../stores/videoStore';
import AddVideo from './AddVideo.vue';
import AppIcon from '../components/AppIcon.vue';
import EditVideo from '../components/EditVideo.vue';
import PageHeader from '../components/PageHeader.vue';
import VideoButton from '../components/VideoButton.vue';
import VideoPlayer from '../components/VideoPlayer.vue';

export default {
name: 'Videos',
components: { AddVideo, AppIcon, EditVideo, PageHeader, VideoButton, VideoPlayer },
props: {
  // Open with the "Add a video" page already showing
  startAdding: { type: Boolean, default: false }
},
data() {
  return {
    searchQuery: '',
    adding: this.startAdding,
    justSaved: false,
    editingVideo: null,

    // player
    playingVideo: null,
    isPlayerOpen: false
  };
},
computed: {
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
  countText() {
    const all = this.allVideos.length;
    const total = all === 1 ? '1 video' : all + ' videos';
    return this.searchQuery.trim() ? this.filteredVideos.length + ' of ' + total : total;
  }
},
methods: {
  onSaved() {
    this.adding = false;
    this.justSaved = true;
    setTimeout(() => (this.justSaved = false), 1200);
  },

  // Player
  openPlayer(v) {
    this.playingVideo = v;
    this.isPlayerOpen = true;
  },
  closePlayer() {
    this.isPlayerOpen = false;
    this.playingVideo = null;
  }
}
};
</script>

<style scoped>
.library {
padding: 16px 20px 20px;
display: flex;
flex-direction: column;
gap: 12px;
}

.search-box {
height: 54px;
padding: 0 4px 0 14px;
border: 2px solid var(--ink);
border-radius: 14px;
background: var(--white);
display: flex;
align-items: center;
gap: 10px;
}
.search-box:focus-within { border-color: var(--blue); }
.search-box input {
flex: 1;
min-width: 0;
height: 100%;
border: 0;
outline: none;
background: none;
font-size: 18px;
font-weight: 600;
-webkit-appearance: none;
appearance: none;
}
.search-box input::-webkit-search-cancel-button { display: none; }
.search-box button {
flex: none;
width: 44px;
height: 44px;
border: 0;
background: none;
display: grid;
place-items: center;
}

.video-list {
display: flex;
flex-direction: column;
gap: 8px;
}
.note { font-size: 17px; color: var(--muted); }

.toast {
position: fixed;
left: 50%;
bottom: calc(96px + env(safe-area-inset-bottom));
z-index: 999; /* under open windows */
transform: translateX(-50%);
padding: 12px 22px;
border-radius: 14px;
background: var(--ink);
color: var(--white);
font-weight: 800;
}
</style>
