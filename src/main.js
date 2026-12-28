import { createApp } from 'vue';
import '@fontsource-variable/figtree';
import './styles/global.css';
import App from './App.vue';
import { t } from './i18n';
import { letFullscreenVideosRotate } from './utils/fullscreenRotation';

const app = createApp(App);

// $t('key') gives a text in the chosen language, in every template
app.config.globalProperties.$t = t;

// Global error handler
app.config.errorHandler = (err, vm, info) => {
  console.error('Vue Error:', err);
  console.error('Error Info:', info);
};

letFullscreenVideosRotate();

app.mount('#app');