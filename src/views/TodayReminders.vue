<template>
<div class="today-view">
  <template v-if="todaysVideos.length > 0">
    <div class="hero">
      <img :src="mainPicture" alt="The Mad Hatter dancing in front of a tree with books in its branches">
      <div class="hero-row">
        <span class="logo">Futterwacken</span>
        <button class="round-btn" aria-label="Settings" @click="app.openMenu()">
          <AppIcon name="menu" />
        </button>
      </div>
    </div>

    <div class="reviews">
      <h1>{{ heading }}</h1>
      <VideoButton
        v-for="reminder in todaysVideos"
        :key="reminder.id + '-' + reminder.reminderIndex"
        :video="reminder"
        :day="reminder.currentReminder.day"
        :done="reminder.currentReminder.completed"
        @open="openVideoPlayer(reminder)"
      >
        <button
          :class="['check', { done: reminder.currentReminder.completed }]"
          :aria-pressed="reminder.currentReminder.completed ? 'true' : 'false'"
          :aria-label="'Watched: ' + reminder.title"
          @click="handleToggleWatched(reminder)"
        >
          <AppIcon v-if="reminder.currentReminder.completed" name="check" />
        </button>
      </VideoButton>
    </div>
  </template>

  <template v-else>
    <PageHeader title="Today" :subtitle="todayDate" />
    <section class="nothing">
      <img :src="dancePicture" alt="The Mad Hatter dancing with open arms">
      <h2>No videos for today</h2>
      <p>{{ hasVideos ? 'Dance an old favourite, or learn something new.' : 'Add your first video and start learning.' }}</p>
      <div class="nothing-buttons">
        <button v-if="hasVideos" class="row-btn blue" @click="app.navigate('videos')">
          Choose a video <AppIcon name="next" :size="18" />
        </button>
        <button :class="['row-btn', { blue: !hasVideos }]" @click="app.navigate('videos', { add: true })">
          Add a new video <AppIcon name="next" :size="18" />
        </button>
      </div>
    </section>
  </template>

  <EditVideo v-if="editingVideo" :video="editingVideo" @close="editingVideo = null" />

  <!-- Video Player -->
  <VideoPlayer
    :video="selectedVideo"
    :is-open="isPlayerOpen"
    :show-mark-watched="!!selectedVideo && !selectedVideo.currentReminder.completed"
    is-todays-review
    @close="closeVideoPlayer"
    @edit="editingVideo = $event"
    @mark-watched="markVideoWatched"
  />
</div>
</template>

<script>
import { videoStore } from '../stores/videoStore';
import AppIcon from '../components/AppIcon.vue';
import EditVideo from '../components/EditVideo.vue';
import PageHeader from '../components/PageHeader.vue';
import VideoButton from '../components/VideoButton.vue';
import VideoPlayer from '../components/VideoPlayer.vue';
import mainPicture from '../assets/look/main.jpg';
import dancePicture from '../assets/look/dance.jpg';

export default {
name: 'TodayReminders',
components: { AppIcon, EditVideo, PageHeader, VideoButton, VideoPlayer },
inject: ['app'],
data() {
  return {
    mainPicture,
    dancePicture,
    selectedVideo: null,
    editingVideo: null,
    isPlayerOpen: false
  };
},
computed: {
  todaysVideos() {
    if (!videoStore || !videoStore.getTodaysReminders) return [];
    return videoStore.getTodaysReminders();
  },
  heading() {
    const left = this.todaysVideos.filter(v => !v.currentReminder.completed).length;
    if (left === 0) return 'All danced for today!';
    return left === 1 ? '1 video left for today' : left + ' videos for today';
  },
  hasVideos() {
    return videoStore.videos.length > 0;
  },
  todayDate() {
    return new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  }
},
methods: {
  openVideoPlayer(reminder) {
    this.selectedVideo = reminder;
    this.isPlayerOpen = true;
  },
  closeVideoPlayer() {
    this.isPlayerOpen = false;
    this.selectedVideo = null;
  },
  markVideoWatched() {
    if (this.selectedVideo && this.selectedVideo.currentReminder && !this.selectedVideo.currentReminder.completed) {
      this.handleToggleWatched(this.selectedVideo);
    }
  },
  handleToggleWatched(reminder) {
    if (!videoStore.toggleWatched) return;
    videoStore.toggleWatched(reminder.id, reminder.reminderIndex);
    this.$forceUpdate();
  }
}
};
</script>

<style scoped>
.hero { position: relative; height: 344px; }
.hero img {
display: block;
width: 100%;
height: 100%;
object-fit: cover;
}
.hero-row {
position: absolute;
left: 20px;
right: 16px;
top: 8px;
display: flex;
justify-content: space-between;
align-items: center;
}
.logo {
font-size: 28px;
line-height: 44px;
font-weight: 800;
letter-spacing: -.03em;
}

/* The list overlaps the painting a little */
.reviews {
position: relative;
margin-top: -20px;
padding: 22px 20px 20px;
border-radius: 22px 22px 0 0;
background: var(--page);
display: flex;
flex-direction: column;
gap: 10px;
}
.reviews h1 {
margin-bottom: 2px;
font-size: 25px;
letter-spacing: -.02em;
}

.check {
flex: none;
margin-right: 10px;
width: 46px;
height: 46px;
border: 2px solid var(--faded);
border-radius: 23px;
display: grid;
place-items: center;
background: var(--white);
}
.check.done { border-color: var(--yellow); background: var(--yellow); }
.check .app-icon { stroke-width: 3; }

.nothing { padding: 28px 20px 20px; }
.nothing img {
display: block;
width: 100%;
height: 170px;
margin-bottom: 18px;
border-radius: 16px;
object-fit: cover;
}
.nothing h2 { font-size: 25px; }
.nothing p {
margin: 8px 0 18px;
font-size: 17px;
color: var(--muted);
text-wrap: balance;
}
.nothing-buttons {
display: flex;
flex-direction: column;
gap: 10px;
}
</style>
