<template>
<div class="welcome">
  <div class="scroll">
    <template v-if="step === 'language'">
      <div class="picture">
        <img :src="picture" :alt="$t('today.picture')">
        <span class="logo">Futterwacken</span>
      </div>
      <section>
        <h1>{{ $t('welcome.choose') }}</h1>
        <p>{{ $t('welcome.later') }}</p>
        <LanguageList @pick="previewLanguage" />
      </section>
    </template>

    <template v-else>
      <iframe
        v-if="watching"
        class="video"
        referrerpolicy="strict-origin-when-cross-origin"
        :src="tutorial.embed"
        :title="$t('welcome.videoTitle')"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowfullscreen
      ></iframe>
      <div v-else class="picture">
        <img :src="picture" :alt="$t('today.picture')">
        <span class="logo">Futterwacken</span>
      </div>
      <section>
        <a v-if="watching" class="youtube-link" :href="tutorial.page" target="_blank" rel="noopener">{{ $t('player.notPlaying') }}</a>
        <template v-else>
          <h1>{{ $t('welcome.videoTitle') }}</h1>
          <p>{{ $t('welcome.videoText') }}</p>
          <p v-if="!tutorial.translated">{{ $t('tutorial.inEnglish') }}</p>
        </template>
      </section>
    </template>
  </div>

  <div class="bottom">
    <button v-if="step === 'language'" class="main-btn" @click="confirmLanguage">{{ $t('welcome.continue') }}</button>
    <button v-else-if="watching" class="main-btn" @click="$emit('done')">{{ $t('welcome.start') }}</button>
    <template v-else>
      <button class="main-btn" @click="watching = true">
        <AppIcon name="video" /> {{ $t('welcome.watch') }}
      </button>
      <button class="plain-btn" @click="$emit('done')">{{ $t('welcome.skip') }}</button>
    </template>
  </div>
</div>
</template>

<script>
import AppIcon from './AppIcon.vue';
import LanguageList from './LanguageList.vue';
import picture from '../assets/look/main.jpg';
import { getLanguage, previewLanguage, setLanguage } from '../i18n';
import { getTutorial } from '../utils/tutorial';

// Shown once, before the app: choose a language, then watch the tutorial or skip it
export default {
name: 'WelcomePage',
components: { AppIcon, LanguageList },
emits: ['done'],
data() {
  return {
    picture,
    step: 'language', // 'language' | 'video'
    watching: false
  };
},
computed: {
  tutorial() {
    return getTutorial();
  }
},
methods: {
  previewLanguage,
  confirmLanguage() {
    setLanguage(getLanguage().code);
    this.step = 'video';
  }
}
};
</script>

<style scoped>
.welcome {
height: 100%;
max-width: var(--page-width);
margin: 0 auto;
padding-top: env(safe-area-inset-top);
display: flex;
flex-direction: column;
background: var(--page);
}
.scroll {
flex: 1;
min-height: 0;
display: flex;
flex-direction: column;
overflow-y: auto;
}

.picture {
position: relative;
flex: 1 0 130px;
max-height: 340px;
overflow: hidden;
}
.picture img {
position: absolute;
width: 100%;
height: 100%;
object-fit: cover;
object-position: top; /* keeps the hat below the logo on short phones */
}
.logo {
position: absolute;
left: 20px;
top: 8px;
font-size: 28px;
line-height: 44px;
font-weight: 800;
letter-spacing: -.03em;
}

section { flex: none; padding: 20px; }
h1 {
font-size: 30px;
line-height: 1.1;
letter-spacing: -.02em;
}
p { margin-top: 8px; font-size: 17px; color: var(--muted); }
.languages { margin-top: 18px; }

/* The tutorial is an upright video */
.video {
flex: 1;
min-height: 300px;
width: 100%;
border: 0;
background: var(--ink);
}
.youtube-link {
font-size: 15px;
font-weight: 700;
color: var(--blue);
}

.bottom {
flex: none;
padding: 12px 20px calc(18px + env(safe-area-inset-bottom));
background: var(--white);
border-top: 1px solid var(--line);
}
</style>
