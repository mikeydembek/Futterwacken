<template>
<nav class="tab-bar" aria-label="Main menu">
  <button
    v-for="tab in tabs"
    :key="tab.id"
    :class="['tab', { active: activeTab === tab.id }]"
    :aria-current="activeTab === tab.id ? 'page' : null"
    @click="$emit('change-tab', tab.id)"
  >
    <AppIcon :name="tab.icon" :size="24" />
    {{ tab.label }}
  </button>
</nav>
</template>

<script>
import AppIcon from './AppIcon.vue';

export default {
name: 'TabBar',
components: { AppIcon },
props: {
  activeTab: {
    type: String,
    required: true
  }
},
emits: ['change-tab'],
data() {
  return {
    tabs: [
      { id: 'videos', label: 'Videos', icon: 'video' },
      { id: 'today', label: 'Today', icon: 'hat' },
      { id: 'calendar', label: 'Calendar', icon: 'calendar' }
    ]
  };
}
};
</script>

<style scoped>
.tab-bar {
flex: none;
display: grid;
grid-template-columns: repeat(3, minmax(0, 1fr));
background: var(--white);
border-top: 1px solid var(--line);
padding-bottom: env(safe-area-inset-bottom);
}
.tab {
height: 75px;
display: flex;
flex-direction: column;
align-items: center;
justify-content: center;
gap: 4px;
border: 0;
background: none;
color: var(--muted);
font-size: 14px;
font-weight: 700;
}
.tab.active { color: var(--blue); }
</style>
