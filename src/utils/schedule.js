// The review schedule: fixed days 1, 2, 5, 12 and 42 (stored on each video),
// then a repeat every 30 days until the user picks "Don't show again".
//
// Repeats are worked out from the day 42 date instead of being stored, so they
// never run out. Only the finished ones are saved, as video.completedRepeats
// (1 = first repeat after day 42, 2 = second, ...).
const REPEAT_EVERY_DAYS = 30;
const MS_PER_DAY = 86400000;

// Number of the local calendar day, so clock changes don't shift dates
function dayIndex(value) {
  const d = new Date(value);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / MS_PER_DAY);
}

function lastFixedReminder(video) {
  const list = video.reminders || [];
  return list[list.length - 1];
}

function getRepeat(video, n) {
  const last = lastFixedReminder(video);
  const date = new Date(last.date);
  date.setDate(date.getDate() + n * REPEAT_EVERY_DAYS);
  return {
    reminder: {
      day: last.day + n * REPEAT_EVERY_DAYS,
      date: date.toISOString(),
      completed: (video.completedRepeats || []).indexOf(n) !== -1,
      isRepeat: true
    },
    reminderIndex: video.reminders.length + n - 1
  };
}

// True when the user chose "Don't show again"
export function isStopped(video) {
  return video.isActive === false;
}

// Reviews of this video on one calendar date, as { reminder, reminderIndex }
export function getReviewsOn(video, date) {
  const last = lastFixedReminder(video);
  if (isStopped(video) || !last) return [];

  const target = dayIndex(date);
  const reviews = [];
  video.reminders.forEach(function(reminder, reminderIndex) {
    if (dayIndex(reminder.date) === target) reviews.push({ reminder, reminderIndex });
  });

  const daysAfterLast = target - dayIndex(last.date);
  if (daysAfterLast > 0 && daysAfterLast % REPEAT_EVERY_DAYS === 0) {
    reviews.push(getRepeat(video, daysAfterLast / REPEAT_EVERY_DAYS));
  }
  return reviews;
}

// The next review still to do, today or later. Missed dates are skipped.
export function getNextReview(video) {
  const last = lastFixedReminder(video);
  if (isStopped(video) || !last) return null;

  const today = dayIndex(new Date());
  const fixed = video.reminders.find(function(r) {
    return !r.completed && dayIndex(r.date) >= today;
  });
  if (fixed) return fixed;

  let n = Math.max(1, Math.ceil((today - dayIndex(last.date)) / REPEAT_EVERY_DAYS));
  while (getRepeat(video, n).reminder.completed) n++;
  return getRepeat(video, n).reminder;
}

// Tick or untick one review. Returns the new state.
export function toggleReview(video, reminderIndex) {
  const fixed = video.reminders[reminderIndex];
  if (fixed) {
    fixed.completed = !fixed.completed;
    return fixed.completed;
  }

  const n = reminderIndex - video.reminders.length + 1;
  const done = video.completedRepeats || [];
  const wasDone = done.indexOf(n) !== -1;
  video.completedRepeats = wasDone
    ? done.filter(function(x) { return x !== n; })
    : done.concat(n);
  return !wasDone;
}
