<template>
<div class="about-section">
  <div class="picture">
    <img :src="picture" alt="A colourful tree with open books in its branches">
    <button class="round-btn" aria-label="Back" @click="app.backToMenu()">
      <AppIcon name="back" />
    </button>
  </div>

  <section>
    <h1>Futterwacken</h1>
    <p>Learn from videos by coming back to them. Add a video and the app shows it again on the right days, until you know it by heart.</p>

    <h2>When a video comes back</h2>
    <div class="days">
      <DayTag v-for="day in [1, 2, 5, 12, 42]" :key="day" :day="day" />
    </div>
    <p>Then every 30 days, until you choose “Don’t show again” under the video.</p>

    <p class="version">Version 1.0.0</p>
  </section>
</div>
</template>

<script>
import AppIcon from './AppIcon.vue';
import DayTag from './DayTag.vue';
import picture from '../assets/look/tree.jpg';

export default {
name: 'AboutSection',
components: { AppIcon, DayTag },
inject: ['app'],
data() {
  return { picture };
}
};
</script>

<style scoped>
.picture { position: relative; height: 200px; }
.picture img {
display: block;
width: 100%;
height: 100%;
object-fit: cover;
}
.picture .round-btn { position: absolute; left: 16px; top: 14px; }

section { padding: 18px 20px 20px; }
h1 {
font-size: 32px;
line-height: 1.1;
letter-spacing: -.02em;
}
h2 { font-size: 24px; }
p {
margin: 10px 0 22px;
font-size: 17px;
line-height: 1.5;
}
.days {
margin-top: 12px;
display: flex;
flex-wrap: wrap;
gap: 6px;
}
.version { margin: 0; font-size: 15px; color: var(--muted); }
</style>
