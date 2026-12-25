<template>
<div class="calendar-view">
  <PageHeader :title="monthYearDisplay" picture="watch" low>
    <button class="round-btn" @click="previousMonth" :aria-label="$t('calendar.previous')">
      <AppIcon name="back" />
    </button>
    <button class="round-btn" @click="nextMonth" :aria-label="$t('calendar.next')">
      <AppIcon name="next" />
    </button>
  </PageHeader>

  <!-- Calendar Container -->
  <div
    class="calendar-container"
    @touchstart.passive="onSwipeStart"
    @touchend.passive="onSwipeEnd"
    @touchcancel.passive="swipeStart = null"
  >
    <!-- Weekday headers -->
    <div class="weekdays">
      <span v-for="day in weekdays" :key="day">{{ day }}</span>
    </div>

    <!-- Calendar grid -->
    <div
      :key="currentYear + '-' + currentMonth"
      :class="['calendar-grid', slideClass]"
    >
      <button
        v-for="day in calendarDays"
        :key="day.dateString"
        @click="selectDay(day)"
        :style="day.dayNumber === 1 ? { gridColumnStart: firstColumn } : null"
        :aria-label="day.label"
        :aria-pressed="day.dateString === selectedDate ? 'true' : 'false'"
        :class="['calendar-day', {
          'has-videos': day.reminders.length,
          'past': day.isPast,
          'today': day.isToday,
          'selected': day.dateString === selectedDate
        }]"
      >
        {{ day.dayNumber }}

        <!-- Reminder dots, following the curve of the day's circle -->
        <span
          v-for="(rem, i) in day.reminders.slice(0, maxDots)"
          :key="i"
          class="dot"
          :class="getDotClass(rem)"
          :style="getDotPosition(i, Math.min(day.reminders.length, maxDots))"
        />
      </button>
    </div>
  </div>

  <!-- Selected Day Details -->
  <section class="day-details">
    <h2>{{ selectedDateDisplay }}</h2>
    <VideoButton
      v-for="rem in selectedDayReminders"
      :key="rem.id + '-' + rem.reminderIndex"
      :video="rem"
      @open="openPlayer(rem)"
    />
    <p v-if="selectedDate && selectedDayReminders.length === 0">{{ $t('calendar.none') }}</p>
  </section>

  <EditVideo v-if="editingVideo" :video="editingVideo" @close="editingVideo = null" />

  <!-- Video Player -->
  <VideoPlayer
    :video="playingVideo"
    :is-open="isPlayerOpen"
    :show-mark-watched="false"
    @close="closePlayer"
    @edit="editingVideo = $event"
  />
</div>
</template>

<script>
import { capitalise, formatDate, t } from '../i18n';
import { videoStore } from '../stores/videoStore';
import { getReviewsOn } from '../utils/schedule';
import AppIcon from '../components/AppIcon.vue';
import EditVideo from '../components/EditVideo.vue';
import PageHeader from '../components/PageHeader.vue';
import VideoButton from '../components/VideoButton.vue';
import VideoPlayer from '../components/VideoPlayer.vue';

// Dots sit on a ring inside the day's circle; 12 of them close the ring
const MAX_DOTS = 12;
const DOT_STEP_DEGREES = 360 / MAX_DOTS;
const DOT_RING_RADIUS = 40; // % of the day's width

const MIN_SWIPE_PX = 50;

export default {
name: 'Calendar',
components: { AppIcon, EditVideo, PageHeader, VideoButton, VideoPlayer },
data() {
  return {
    currentMonth: new Date().getMonth(),
    currentYear: new Date().getFullYear(),
    selectedDate: null,
    maxDots: MAX_DOTS,
    swipeStart: null,
    slideClass: '', // which side the new month slides in from

    editingVideo: null,

    // player
    playingVideo: null,
    isPlayerOpen: false
  };
},
computed: {
  weekdays() {
    return t('calendar.weekdays').split(' ');
  },
  monthYearDisplay() {
    const date = new Date(this.currentYear, this.currentMonth);
    return capitalise(formatDate(date, { month: 'long' })) + ' ' + this.currentYear;
  },
  // Column of the 1st; the week starts on Monday
  firstColumn() {
    return (new Date(this.currentYear, this.currentMonth, 1).getDay() + 6) % 7 + 1;
  },
  calendarDays() {
    const days = [];
    const count = new Date(this.currentYear, this.currentMonth + 1, 0).getDate();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 1; i <= count; i++) {
      const date = new Date(this.currentYear, this.currentMonth, i);
      const reminders = this.getRemindersForDate(date);

      days.push({
        dateString: this.getDateString(date),
        dayNumber: i,
        isToday: date.getTime() === today.getTime(),
        isPast: date < today,
        label: formatDate(date, { day: 'numeric', month: 'long' }) +
          ', ' + t('video.count', { n: reminders.length }),
        reminders
      });
    }
    return days;
  },
  selectedDayReminders() {
    if (!this.selectedDate) return [];
    const found = this.calendarDays.find(function(d) { return d.dateString === this.selectedDate; }.bind(this));
    return found ? found.reminders : [];
  },
  selectedDateDisplay() {
    if (!this.selectedDate) return t('calendar.tapDay');
    const parts = this.selectedDate.split('-');
    const y = +parts[0];
    const m = +parts[1] - 1;
    const d = +parts[2];
    const date = new Date(y, m, d);
    const text = formatDate(date, {
      weekday: 'long', month: 'long', day: 'numeric'
    });
    return this.selectedDate === this.getDateString(new Date()) 
      ? t('calendar.today', { date: text })
      : capitalise(text);
  }
},
methods: {
  previousMonth() {
    if (this.currentMonth === 0) {
      this.currentMonth = 11;
      this.currentYear--;
    } else {
      this.currentMonth--;
    }
    this.selectedDate = null;
    this.slideClass = 'slide-from-left';
  },
  nextMonth() {
    if (this.currentMonth === 11) {
      this.currentMonth = 0;
      this.currentYear++;
    } else {
      this.currentMonth++;
    }
    this.selectedDate = null;
    this.slideClass = 'slide-from-right';
  },
  onSwipeStart(event) {
    // A second finger means a pinch, not a swipe
    if (event.touches.length !== 1) {
      this.swipeStart = null;
      return;
    }
    const touch = event.touches[0];
    this.swipeStart = { x: touch.clientX, y: touch.clientY };
  },
  onSwipeEnd(event) {
    if (!this.swipeStart) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - this.swipeStart.x;
    const dy = touch.clientY - this.swipeStart.y;
    this.swipeStart = null;

    // Ignore taps and mostly vertical moves (scrolling the page)
    if (Math.abs(dx) < MIN_SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) this.nextMonth();
    else this.previousMonth();
  },
  selectDay(day) {
    this.selectedDate = day.dateString;
  },
  getDateString(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  },
  getRemindersForDate(date) {
    const reminders = [];
    (videoStore.videos || []).forEach(function(video) {
      getReviewsOn(video, date).forEach(function(review) {
        reminders.push(Object.assign({}, video, {
          currentReminder: review.reminder,
          reminderIndex: review.reminderIndex
        }));
      });
    });
    return reminders;
  },
  isPast(rem) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return new Date(rem.currentReminder.date) < today;
  },
  getDotClass(rem) {
    if (rem.currentReminder.completed) return 'dot-done';
    return this.isPast(rem) ? 'dot-past' : 'dot-pending';
  },
  // Dots spread out evenly from the bottom of the circle, left to right
  getDotPosition(index, count) {
    const degrees = (index - (count - 1) / 2) * DOT_STEP_DEGREES;
    const angle = degrees * Math.PI / 180;
    return {
      left: (50 + DOT_RING_RADIUS * Math.sin(angle)) + '%',
      top: (50 + DOT_RING_RADIUS * Math.cos(angle)) + '%'
    };
  },

  openPlayer(rem) {
    this.playingVideo = rem;
    this.isPlayerOpen = true;
  },
  closePlayer() {
    this.isPlayerOpen = false;
    this.playingVideo = null;
  }
},
mounted() {
  // Auto-select today if it has reminders
  const todayString = this.getDateString(new Date());
  const todays = this.getRemindersForDate(new Date());
  if (todays.length > 0) {
    this.selectedDate = todayString;
  }
}
};
</script>

<style scoped>
/* Calendar Container */
.calendar-container {
padding: 14px 14px 0;
overflow-x: hidden;
touch-action: pan-y; /* sideways moves are month swipes */
}
.weekdays, .calendar-grid {
display: grid;
grid-template-columns: repeat(7, minmax(0, 1fr));
gap: 4px;
text-align: center;
}
.weekdays {
margin-bottom: 4px;
font-size: 13px;
font-weight: 700;
color: var(--muted);
}

.slide-from-right { animation: slide-from-right .2s ease-out; }
.slide-from-left { animation: slide-from-left .2s ease-out; }
@keyframes slide-from-right {
from { transform: translateX(40%); opacity: 0; }
}
@keyframes slide-from-left {
from { transform: translateX(-40%); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
.slide-from-right, .slide-from-left { animation: none; }
}

/* Day cell */
.calendar-day {
position: relative;
width: 100%;
max-width: 56px;
aspect-ratio: 1;
justify-self: center;
border: 2px solid transparent;
border-radius: 50%;
background: none;
font-size: 16px;
font-weight: 700;
}
.calendar-day.past { color: var(--faded); }
.calendar-day.has-videos { background: var(--box); }
.calendar-day.today { border-color: var(--ink); }
.calendar-day.selected {
border-color: var(--blue);
background: var(--blue);
color: var(--white);
}

/* Reminder dots: blue = watched, red = to watch, empty = a past day not watched */
.dot {
position: absolute;
transform: translate(-50%, -50%);
width: 6px;
height: 6px;
border: 1.5px solid;
border-radius: 50%;
}
.dot-done { border-color: var(--blue); background: var(--blue); }
.dot-pending { border-color: var(--dot); background: var(--dot); }
.dot-past { border-color: var(--faded); }
.selected .dot { border-color: var(--white); }
.selected .dot-done { background: var(--white); }
.selected .dot-pending { border-color: var(--yellow); background: var(--yellow); }

/* Videos of the selected day */
.day-details {
padding: 18px 20px 20px;
display: flex;
flex-direction: column;
gap: 8px;
}
.day-details h2 {
margin-bottom: 2px;
font-size: 16px;
color: var(--blue);
}
.day-details p { font-size: 17px; color: var(--muted); }
</style>
