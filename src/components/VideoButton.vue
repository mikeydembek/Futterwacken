<template>
<button class="video-button" @click="$emit('open')">
  <span class="video-name">{{ video.title }}</span>
  <span class="video-source">
    <span class="source-dot" :class="video.isFileUpload ? 'dot-file' : 'dot-link'"></span>
    {{ video.isFileUpload ? 'Uploaded' : 'Link' }}
  </span>
</button>
</template>

<script>
// One video in a list: the whole thing is a button that opens the player
export default {
name: 'VideoButton',
props: {
  video: { type: Object, required: true }
},
emits: ['open']
};
</script>

<style scoped>
.video-button {
width: 100%;
min-height: 56px;
display: flex;
align-items: center;
justify-content: space-between;
gap: var(--space-md);
padding: 12px 18px;
border-radius: 16px;
border: 1px solid #6B7280;
background: var(--bg-secondary);
color: var(--text-primary);
font-family: inherit;
text-align: left;
cursor: pointer;
transition: transform .1s ease, border-color .15s ease;
-webkit-tap-highlight-color: transparent;
}
.video-button:active { transform: scale(0.98); }
.video-button:focus-visible { border-color: var(--accent-primary); outline: none; }

.video-name {
min-width: 0;
font-size: 15px;
font-weight: 600;
overflow-wrap: anywhere;
}

.video-source {
flex-shrink: 0;
display: inline-flex;
align-items: center;
gap: 6px;
font-size: 12px;
color: var(--text-secondary);
}
.source-dot { width: 6px; height: 6px; border-radius: 50%; }
.dot-file { background: var(--text-secondary); }
.dot-link { background: var(--accent-primary); }
</style>
