<template>
<div class="about-section">
  <div class="picture">
    <img :src="picture" :alt="$t('about.picture')">
    <button class="round-btn" :aria-label="$t('common.back')" @click="app.backToMenu()">
      <AppIcon name="back" />
    </button>
  </div>

  <section>
    <h1>Futterwacken</h1>
    <p>{{ $t('about.intro') }}</p>
    <a class="row-btn blue tutorial" :href="tutorial.page" target="_blank" rel="noopener">
      {{ $t('about.tutorial') }} <AppIcon name="video" />
    </a>
    <p v-if="!tutorial.translated" class="tutorial-note">{{ $t('tutorial.inEnglish') }}</p>

    <h2>{{ $t('about.howTo') }}</h2>
    <ol class="steps">
      <li>
        <h3>{{ $t('add.title') }}</h3>
        <p>{{ $t('about.addText', { videos: $t('tabs.videos'), add: $t('add.title') }) }}</p>
        <div class="figure" inert aria-hidden="true">
          <span class="main-btn"><AppIcon name="plus" /> {{ $t('add.title') }}</span>
        </div>
      </li>

      <li>
        <h3>{{ $t('about.watch') }}</h3>
        <p>{{ $t('about.watchText', { today: $t('tabs.today') }) }}</p>
        <div class="figure days">
          <DayTag v-for="day in [1, 2, 5, 12, 42]" :key="day" :day="day" />
          <span class="then">{{ $t('about.thenEvery') }}</span>
        </div>
      </li>

      <li>
        <h3>{{ $t('about.tick') }}</h3>
        <p>{{ $t('about.tickText', { markWatched: $t('player.markWatched') }) }}</p>
        <div class="figure" inert aria-hidden="true">
          <VideoButton :video="example" :day="5" done>
            <span class="tick"><AppIcon name="check" /></span>
          </VideoButton>
        </div>
      </li>

      <li>
        <h3>{{ $t('about.coming') }}</h3>
        <p>{{ $t('about.comingText', { calendar: $t('tabs.calendar') }) }}</p>
        <div class="figure dots">
          <span><i class="dot to-watch"></i> {{ $t('about.toWatch') }}</span>
          <span><i class="dot watched"></i> {{ $t('about.watched') }}</span>
          <span><i class="dot"></i> {{ $t('about.notWatched') }}</span>
        </div>
      </li>

      <li>
        <h3>{{ $t('about.reminder') }}</h3>
        <p>{{ $t('about.reminderText', { notifications: $t('notifications.title') }) }}</p>
        <button class="row-btn" @click="app.navigate('notifications')">
          {{ $t('notifications.title') }} <AppIcon name="bell" :size="18" />
        </button>
      </li>
    </ol>

    <h2>{{ $t('about.under') }}</h2>
    <ul class="options">
      <li><AppIcon name="edit" /> <span><b>{{ $t('player.edit') }}</b> {{ $t('about.editDoes') }}</span></li>
      <li><AppIcon name="eyeOff" /> <span><b>{{ $t('player.dontShow') }}</b> {{ $t('about.dontShowDoes') }}</span></li>
      <li class="delete"><AppIcon name="trash" /> <span><b>{{ $t('player.delete') }}</b> {{ $t('about.deleteDoes') }}</span></li>
    </ul>

    <h2>{{ $t('about.goodToKnow') }}</h2>
    <p>{{ $t('about.missed') }}</p>
    <p>{{ $t('about.kept', { backup: $t('backup.title') }) }}</p>

    <p class="version">{{ $t('about.version', { version: '1.0.0' }) }}</p>
  </section>
</div>
</template>

<script>
import AppIcon from './AppIcon.vue';
import DayTag from './DayTag.vue';
import VideoButton from './VideoButton.vue';
import picture from '../assets/look/tree.jpg';
import { t } from '../i18n';
import { getTutorial } from '../utils/tutorial';

export default {
name: 'AboutSection',
components: { AppIcon, DayTag, VideoButton },
inject: ['app'],
data() {
  return { picture };
},
computed: {
  tutorial() {
    return getTutorial();
  },
  example() {
    return { title: t('about.example') };
  }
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
h2 { margin-top: 32px; font-size: 24px; }
h3 { font-size: 19px; }
p {
margin-top: 10px;
font-size: 17px;
line-height: 1.5;
}
ol, ul { list-style: none; }
.tutorial { margin-top: 18px; text-decoration: none; }
.tutorial-note { margin-top: 8px; font-size: 15px; color: var(--muted); }

/* Numbered steps, each with a small picture of the real thing */
.steps { counter-reset: step; }
.steps li {
position: relative;
margin-top: 22px;
padding-left: 46px;
counter-increment: step;
}
.steps li::before {
content: counter(step);
position: absolute;
left: 0;
top: -4px;
width: 32px;
height: 32px;
border-radius: 16px;
display: grid;
place-items: center;
background: var(--yellow);
font-weight: 800;
}
.steps p { margin-top: 4px; }
.figure { margin-top: 12px; }
.steps .row-btn { margin-top: 12px; }

.days, .dots {
display: flex;
flex-wrap: wrap;
align-items: center;
gap: 6px;
}
.then { font-size: 15px; font-weight: 700; }

.tick {
flex: none;
margin-right: 10px;
width: 46px;
height: 46px;
border-radius: 23px;
display: grid;
place-items: center;
background: var(--yellow);
}
.tick .app-icon { stroke-width: 3; }

/* Same colours as the dots in views/Calendar.vue */
.dots { gap: 8px 16px; font-size: 15px; font-weight: 700; }
.dots span { display: flex; align-items: center; gap: 7px; }
.dot {
width: 12px;
height: 12px;
border: 2px solid var(--faded);
border-radius: 50%;
}
.dot.to-watch { border-color: var(--dot); background: var(--dot); }
.dot.watched { border-color: var(--blue); background: var(--blue); }

.options li {
margin-top: 14px;
display: flex;
gap: 14px;
font-size: 17px;
line-height: 1.4;
}
.options .delete .app-icon { color: var(--red); }

.version { margin-top: 28px; font-size: 15px; color: var(--muted); }
</style>
