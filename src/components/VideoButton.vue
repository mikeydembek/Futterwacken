<template>
<button class="video-button" @click="$emit('open')">
  <span class="video-name">{{ video.title }}</span>
  <span class="video-source">{{ video.isFileUpload ? 'Uploaded' : 'Link' }}</span>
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
gap: 12px;
padding: 8px 14px 8px 16px;
border: 0;
border-radius: 12px;
background: var(--box);
text-align: left;
}
.video-name {
flex: 1;
min-width: 0;
font-size: 17px;
line-height: 1.25;
font-weight: 800;
overflow-wrap: anywhere;
}
.video-source {
flex: none;
font-size: 15px;
color: var(--muted);
}
</style>
