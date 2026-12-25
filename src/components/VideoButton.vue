<template>
<div :class="['video-button', { pressed }]">
  <button
    :class="['open', { 'two-lines': day }]"
    @pointerdown="pressed = true"
    @pointerup="pressed = false"
    @pointerleave="pressed = false"
    @pointercancel="pressed = false"
    @click="open"
  >
    <span :class="['video-name', { done }]">{{ video.title }}</span>
    <span class="video-info">
      <DayTag v-if="day" :day="day" />
      {{ $t(video.isFileUpload ? 'video.uploaded' : 'video.link') }}
    </span>
  </button>
  <!-- A second control on the same button, such as the "watched" circle -->
  <slot />
</div>
</template>

<script>
import DayTag from './DayTag.vue';

// How long a quick tap stays pushed in before the player opens over it
const PRESS_MS = 110;

// One video in a list: a raised button that pushes in and opens the player
export default {
name: 'VideoButton',
components: { DayTag },
props: {
  video: { type: Object, required: true },
  // Shows which review this is, on a second line
  day: { type: Number, default: 0 },
  done: { type: Boolean, default: false }
},
emits: ['open'],
data() {
  return { pressed: false };
},
methods: {
  open() {
    if (this.opening) return;
    this.pressed = true;
    this.opening = setTimeout(() => {
      this.opening = null;
      this.pressed = false;
      this.$emit('open');
    }, PRESS_MS);
  }
},
beforeUnmount() {
  clearTimeout(this.opening);
}
};
</script>

<style scoped>
.video-button {
display: flex;
align-items: center;
margin-bottom: 4px; /* room for the edge */
border: 1.5px solid var(--button-edge);
border-radius: 14px;
background: var(--button);
box-shadow: 0 4px 0 var(--button-edge); /* a solid edge, not a soft shadow */
transition: transform .12s ease-out, box-shadow .12s ease-out, background .12s ease-out;
}
.video-button.pressed {
transform: translateY(4px);
box-shadow: 0 0 0 var(--button-edge);
background: var(--button-pressed);
transition-duration: .03s;
}

.open {
flex: 1;
min-width: 0;
min-height: 56px;
padding: 8px 14px 8px 16px;
display: flex;
align-items: center;
gap: 12px;
border: 0;
border-radius: 12px;
background: none;
text-align: left;
}
.open:active { opacity: 1; }
.video-name {
flex: 1;
min-width: 0;
font-size: 17px;
line-height: 1.25;
font-weight: 800;
overflow-wrap: anywhere;
}
.video-name.done { color: var(--muted); }
.video-info {
flex: none;
display: flex;
align-items: center;
gap: 8px;
font-size: 15px;
color: var(--muted);
}

/* With a day: the info goes under the name */
.open.two-lines {
padding: 12px 8px 12px 16px;
flex-direction: column;
align-items: stretch;
gap: 5px;
}
.two-lines .video-info { font-size: 13px; font-weight: 700; }
</style>
