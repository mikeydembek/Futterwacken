<template>
<BottomSheet :title="$t('edit.title')" @close="$emit('close')">
  <form class="form" novalidate @submit.prevent="save">
    <label class="field">
      {{ $t('edit.name') }}
      <input type="text" v-model="title" maxlength="100" :placeholder="$t('edit.nameHint')">
    </label>
    <label v-if="!video.isFileUpload" class="field">
      {{ $t('edit.link') }}
      <input type="url" v-model="url" placeholder="https://youtube.com/watch?v=...">
    </label>
    <label class="field">
      {{ $t('edit.notes') }}
      <textarea v-model="notes" maxlength="500" :placeholder="$t('add.notesHint')"></textarea>
    </label>
    <button type="submit" class="main-btn" :disabled="!canSave">{{ $t('edit.save') }}</button>
  </form>
</BottomSheet>
</template>

<script>
import BottomSheet from './BottomSheet.vue';
import { t } from '../i18n';
import { videoStore } from '../stores/videoStore';

export default {
name: 'EditVideo',
components: { BottomSheet },
props: {
  video: { type: Object, required: true }
},
emits: ['close'],
data() {
  return {
    title: this.video.title || '',
    url: this.video.url || '',
    notes: this.video.notes || ''
  };
},
computed: {
  canSave() {
    if (!this.title.trim()) return false;
    return this.video.isFileUpload || !!this.url.trim();
  }
},
methods: {
  save() {
    if (!this.canSave) return;
    const fields = { title: this.title.trim(), notes: this.notes.trim() };
    if (!this.video.isFileUpload) fields.url = this.url.trim();
    if (!videoStore.updateVideoFields(this.video.id, fields)) {
      alert(t('edit.failed'));
      return;
    }
    this.$emit('close');
  }
}
};
</script>

<style scoped>
.form {
margin-top: 14px;
display: flex;
flex-direction: column;
gap: 14px;
}
.main-btn { margin-top: 6px; }
</style>
