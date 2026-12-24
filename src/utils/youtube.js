// Finds the video in any kind of YouTube link and listens for player errors.

const YOUTUBE_LINK = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:shorts\/|live\/|embed\/|v\/|watch\/?\?(?:\S*?&)?v=))([\w-]{11})(?![\w-])/i;

// The 11-character id, or '' when the link is not a single YouTube video
export function getYouTubeId(url) {
  const match = YOUTUBE_LINK.exec(url || '');
  return match ? match[1] : '';
}

export function getYouTubePage(id) {
  return 'https://www.youtube.com/watch?v=' + id;
}

export function getYouTubeEmbed(id, autoplay) {
  return 'https://www.youtube.com/embed/' + id + '?autoplay=' + (autoplay ? 1 : 0) +
    '&playsinline=1&rel=0&enablejsapi=1&origin=' + encodeURIComponent(window.location.origin);
}

// Why YouTube refused to play, in plain words
// Codes: developers.google.com/youtube/iframe_api_reference#onError
export function describeYouTubeError(code) {
  if (code === 100) return 'This video was removed from YouTube or made private.';
  if (code === 101 || code === 150) return 'The owner of this video only lets it play on YouTube.';
  return 'YouTube could not play this video here (error ' + code + ').';
}

// Calls onError(code) when the player in this iframe reports an error.
// Returns a function that stops listening.
export function watchYouTubeErrors(iframe, onError) {
  let tries = 0;

  function send(message) {
    if (iframe.contentWindow) {
      iframe.contentWindow.postMessage(
        JSON.stringify(Object.assign({ id: 1, channel: 'widget' }, message)),
        'https://www.youtube.com'
      );
    }
  }
  // The player starts answering a moment after it loads, so ask a few times
  const timer = setInterval(function() {
    send({ event: 'listening' });
    send({ event: 'command', func: 'addEventListener', args: ['onError'] });
    if (++tries >= 20) clearInterval(timer);
  }, 500);

  function receive(event) {
    if (event.source !== iframe.contentWindow || event.origin !== 'https://www.youtube.com') return;
    let data;
    try {
      data = JSON.parse(event.data);
    } catch (e) {
      return;
    }
    if (data && data.event === 'onError') onError(Number(data.info));
  }
  window.addEventListener('message', receive);

  return function() {
    clearInterval(timer);
    window.removeEventListener('message', receive);
  };
}
