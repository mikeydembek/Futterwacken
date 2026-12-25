<template>
<div class="sheet-backdrop" @click.self="$emit('close')">
  <div class="sheet" role="dialog" aria-modal="true" :aria-label="title">
    <div v-if="closable" class="sheet-head">
      <h1>{{ title }}</h1>
      <button class="round-btn soft" :aria-label="$t('common.close')" @click="$emit('close')">
        <AppIcon name="close" />
      </button>
    </div>
    <slot />
  </div>
</div>
</template>

<script>
import AppIcon from './AppIcon.vue';

// White panel that slides up from the bottom, over the current page
export default {
name: 'BottomSheet',
components: { AppIcon },
props: {
  title: { type: String, required: true },
  // false = no title row; the content brings its own title and way out
  closable: { type: Boolean, default: true }
},
emits: ['close']
};
</script>

<style scoped>
.sheet-backdrop {
position: fixed;
inset: 0;
z-index: 1000;
display: flex;
align-items: flex-end;
justify-content: center;
background: rgba(30, 14, 30, .62);
animation: fade .2s ease;
}
.sheet {
width: 100%;
max-width: var(--page-width);
max-height: 94%;
overflow-y: auto;
padding: 20px 20px calc(24px + env(safe-area-inset-bottom));
border-radius: 22px 22px 0 0;
background: var(--white);
animation: rise .25s ease;
}
.sheet-head {
display: flex;
align-items: flex-start;
gap: 12px;
}
.sheet-head h1 {
flex: 1;
min-width: 0;
padding-top: 8px;
font-size: 25px;
line-height: 1.2;
overflow-wrap: anywhere;
}

@keyframes fade { from { opacity: 0; } }
@keyframes rise { from { transform: translateY(40px); } }
@media (prefers-reduced-motion: reduce) {
.sheet-backdrop, .sheet { animation: none; }
}
</style>
