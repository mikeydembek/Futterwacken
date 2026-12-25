<template>
<header :class="['page-header', { 'with-back': back, low, long: title.length > LONG_TITLE }]">
  <img class="wall" :src="wall" alt="">
  <img v-if="picture" :class="['picture', 'picture-' + picture]" :src="pictures[picture]" alt="">

  <div class="content">
    <button v-if="back" class="round-btn" :aria-label="$t('common.back')" @click="app.backToMenu()">
      <AppIcon name="back" />
    </button>
    <div v-else class="top-row">
      <span class="logo">Futterwacken</span>
      <button class="round-btn" :aria-label="$t('menu.title')" @click="app.openMenu()">
        <AppIcon name="menu" />
      </button>
    </div>

    <div class="title-row">
      <div class="titles">
        <h1>{{ title }}</h1>
        <p v-if="subtitle">{{ subtitle }}</p>
      </div>
      <slot />
    </div>
  </div>

  <img class="strip" :src="strip" alt="">
</header>
</template>

<script>
import AppIcon from './AppIcon.vue';
import wall from '../assets/look/header-wall.jpg';
import strip from '../assets/look/header-strip.jpg';
import reel from '../assets/look/reel.webp';
import watch from '../assets/look/watch.webp';
import bell from '../assets/look/bell.webp';
import chest from '../assets/look/chest.webp';

// Longer titles, such as "Benachrichtigungen", get smaller letters to stay clear of the picture
const LONG_TITLE = 13;

// Painted header of a page: a wall with an object on it, and a striped edge
export default {
name: 'PageHeader',
components: { AppIcon },
inject: ['app'],
props: {
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  picture: { type: String, default: '' }, // 'reel' | 'watch' | 'bell' | 'chest'
  // Settings pages have a Back button instead of the logo and menu
  back: { type: Boolean, default: false },
  // A smaller title further down, so it fits beside buttons and under the picture
  low: { type: Boolean, default: false }
},
data() {
  return { LONG_TITLE, wall, strip, pictures: { reel, watch, bell, chest } };
}
};
</script>

<style scoped>
.page-header {
position: relative;
overflow: hidden;
padding: 8px 20px 28px;
}
.page-header.with-back { padding: 14px 20px 32px; }

.wall {
position: absolute;
inset: 0;
width: 100%;
height: 100%;
object-fit: cover;
}
.strip {
position: absolute;
left: 0;
bottom: 0;
width: 100%;
height: 12px;
object-fit: cover;
}

.picture {
position: absolute;
width: auto;
}
.picture-reel { right: 74px; top: 12px; height: 138px; }
.picture-watch { right: 106px; top: 8px; height: 96px; }
.picture-bell { right: 30px; top: 10px; height: 128px; }
.picture-chest { right: 27px; top: 10px; height: 128px; }

.content { position: relative; }
.top-row {
display: flex;
align-items: center;
justify-content: space-between;
}
.logo {
font-size: 23px;
line-height: 44px;
font-weight: 800;
letter-spacing: -.03em;
}

.title-row {
display: flex;
align-items: center;
gap: 10px;
margin-top: 6px;
}
.titles { flex: 1; min-width: 0; }
h1 {
font-size: 42px;
line-height: 1.1;
letter-spacing: -.02em;
}
.with-back h1 { font-size: 32px; margin-top: 6px; }
.low .title-row { margin-top: 46px; }
.low h1 { font-size: 30px; }
.titles p { margin-top: 4px; font-size: 16px; }

.with-back.long h1 { font-size: 25px; }

/* Narrow phones: keep the picture clear of the words */
@media (max-width: 379px) {
.picture-reel { right: 70px; height: 118px; }
.picture-watch { right: 78px; height: 84px; }
.picture-bell { right: 16px; height: 104px; }
.picture-chest { right: 16px; height: 110px; }
.low h1 { font-size: 25px; }
}
</style>
