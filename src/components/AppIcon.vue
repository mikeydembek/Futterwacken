<template>
<svg
  class="app-icon"
  :width="size"
  :height="size"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path :d="path" />
</svg>
</template>

<script>
// The line icons of the app, drawn on a 24 x 24 grid
const PATHS = {
  next: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  search: 'M17.5 11a6.5 6.5 0 1 1-13 0a6.5 6.5 0 0 1 13 0M16 16l5 5',
  calendar: 'M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM4 10h16M8 3v4M16 3v4',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  hat: 'M2.5 17.5c3 2.6 16 2.6 19 0M7 19L5.8 5.2c2.6-1.3 9.8-1.3 12.4 0L17 19M6.6 14.2c2.6 1.1 8.2 1.1 10.8 0',
  video: 'M6 5h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM10 9v6l5-3z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  edit: 'M4 20h4L19 9l-4-4L4 16z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM14.8 12a2.8 2.8 0 1 1-5.6 0a2.8 2.8 0 0 1 5.6 0',
  globe: 'M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0M3 12h18M12 3c-5.4 5.4-5.4 12.6 0 18M12 3c5.4 5.4 5.4 12.6 0 18',
  bell: 'M6 17V11a6 6 0 0 1 12 0v6l1.5 1.5h-15zM10 21h4',
  file: 'M12 15V4M8 7.5L12 3.5l4 4M5 12v8h14v-8',
  link: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6'
};
PATHS.eyeOff = PATHS.eye + 'M4 4l16 16';

export default {
name: 'AppIcon',
props: {
  name: { type: String, required: true },
  size: { type: Number, default: 22 }
},
computed: {
  path() {
    return PATHS[this.name];
  }
}
};
</script>

<style scoped>
.app-icon { flex: none; display: block; }
</style>
