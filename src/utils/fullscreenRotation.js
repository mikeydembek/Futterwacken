// The installed app is held upright by "orientation" in manifest.json. A video
// in an iframe (YouTube) filling the screen would be held upright too, so while
// it does, let the screen turn with the phone.
// Uploaded videos are left alone: the browser turns its own <video> player.
export function letFullscreenVideosRotate() {
  const orientation = window.screen && window.screen.orientation;
  // iPhones have no lock()
  if (!orientation || !orientation.lock) return;

  let unlocked = false;
  document.addEventListener('fullscreenchange', function() {
    const element = document.fullscreenElement;
    if (element && element.tagName === 'IFRAME') {
      unlocked = true;
      // Computers refuse, and have nothing to turn
      orientation.lock('any').catch(function() {});
    } else if (unlocked) {
      unlocked = false;
      // Back to what the manifest says
      orientation.unlock();
    }
  });
}
