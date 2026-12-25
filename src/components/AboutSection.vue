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
    <a class="row-btn blue tutorial" :href="tutorialPage" target="_blank" rel="noopener">
      Watch how it works, 1 minute <AppIcon name="video" />
    </a>

    <h2>How to use it</h2>
    <ol class="steps">
      <li>
        <h3>Add a video</h3>
        <p>Open Videos and tap “Add a video”. Paste a link, or pick a video from your phone, and give it a title.</p>
        <div class="figure" inert aria-hidden="true">
          <span class="main-btn"><AppIcon name="plus" /> Add a video</span>
        </div>
      </li>

      <li>
        <h3>Watch it on the right days</h3>
        <p>Today shows what to watch. Tap a video to play it. It comes back on these days:</p>
        <div class="figure days">
          <DayTag v-for="day in [1, 2, 5, 12, 42]" :key="day" :day="day" />
          <span class="then">then every 30 days</span>
        </div>
      </li>

      <li>
        <h3>Tick it off</h3>
        <p>After watching, tap the circle next to the video, or “Mark as watched” under it.</p>
        <div class="figure" inert aria-hidden="true">
          <VideoButton :video="example" :day="5" done>
            <span class="tick"><AppIcon name="check" /></span>
          </VideoButton>
        </div>
      </li>

      <li>
        <h3>See what’s coming</h3>
        <p>Every dot in the Calendar is a video. Tap a day to see its videos, and swipe to change the month.</p>
        <div class="figure dots">
          <span><i class="dot to-watch"></i> To watch</span>
          <span><i class="dot watched"></i> Watched</span>
          <span><i class="dot"></i> Not watched</span>
        </div>
      </li>

      <li>
        <h3>Get a reminder</h3>
        <p>Turn on Notifications and pick a time. You get one reminder a day, only when there is something to watch.</p>
        <button class="row-btn" @click="app.navigate('notifications')">
          Notifications <AppIcon name="bell" :size="18" />
        </button>
      </li>
    </ol>

    <h2>Under every video</h2>
    <ul class="options">
      <li><AppIcon name="edit" /> <span><b>Edit</b> changes the title, link or notes.</span></li>
      <li><AppIcon name="eyeOff" /> <span><b>Don’t show again</b> stops the reviews. The video stays in your list.</span></li>
      <li class="delete"><AppIcon name="trash" /> <span><b>Delete</b> removes the video for good.</span></li>
    </ul>

    <h2>Good to know</h2>
    <p>Missed a day? Nothing happens. Watch any video whenever you like.</p>
    <p>Your videos are kept only on this phone. Backup saves your list to a file, but not the videos you uploaded.</p>

    <p class="version">Version 1.0.0</p>
  </section>
</div>
</template>

<script>
import AppIcon from './AppIcon.vue';
import DayTag from './DayTag.vue';
import VideoButton from './VideoButton.vue';
import picture from '../assets/look/tree.jpg';

const TUTORIAL_PAGE = 'https://www.youtube.com/shorts/Cx7VJk_ZfmU';

export default {
name: 'AboutSection',
components: { AppIcon, DayTag, VideoButton },
inject: ['app'],
data() {
  return {
    picture,
    tutorialPage: TUTORIAL_PAGE,
    example: { title: 'Charleston basics' }
  };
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
