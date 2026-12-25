<template>
<span :class="['day-tag', colour]">{{ $t('video.day', { day }) }}</span>
</template>

<script>
// Which review this is; the colour shows how far along the video is
export default {
name: 'DayTag',
props: {
  day: { type: Number, required: true }
},
computed: {
  colour() {
    if (this.day <= 2) return 'yellow';
    if (this.day <= 5) return 'teal';
    if (this.day <= 12) return 'pink';
    return 'purple';
  }
}
};
</script>

<style scoped>
.day-tag {
padding: 3px 9px;
border-radius: 5px;
font-size: 13px;
font-weight: 700;
white-space: nowrap;
}
.yellow { background: var(--yellow); }
.teal { background: var(--teal); }
.pink { background: var(--pink); }
.purple { background: var(--purple); color: var(--white); }
</style>
