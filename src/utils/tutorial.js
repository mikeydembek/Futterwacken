// The tutorial video on YouTube, in each language that has one.
// To add a language, put its video id here.
import { getLanguage } from '../i18n';
import { getYouTubeEmbed } from './youtube';

const VIDEO_IDS = {
  en: 'Cx7VJk_ZfmU'
};

// The video in the current language, or the English one until it exists
export function getTutorial() {
  const translated = VIDEO_IDS[getLanguage().code];
  const id = translated || VIDEO_IDS.en;
  return {
    translated: !!translated,
    page: 'https://www.youtube.com/shorts/' + id,
    embed: getYouTubeEmbed(id, true)
  };
}
