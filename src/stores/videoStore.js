// This file manages all our video data - like a smart filing cabinet
import { reactive } from 'vue';
import { getReviewsOn, toggleReview } from '../utils/schedule';

// Create our data store
export const videoStore = reactive({
  // Array to hold all videos
  videos: JSON.parse(localStorage.getItem('videos') || '[]'),
  
  // Load videos (for compatibility with new code)
  async loadVideos() {
    this.videos = JSON.parse(localStorage.getItem('videos') || '[]');
    console.log('Loaded videos from storage:', this.videos.length);
  },
  
  // Add a new video
  addVideo(videoData) {
    const video = {
      id: videoData.id || Date.now().toString(),
      title: videoData.title,
      url: videoData.url,
      notes: videoData.notes || '',
      
      // File upload properties
      isFileUpload: videoData.isFileUpload || false,
      fileName: videoData.fileName || null,
      fileSize: videoData.fileSize || null,
      fileType: videoData.fileType || null,
      localFile: videoData.localFile || false,
      hasFile: videoData.hasFile || false,
      
      dateAdded: videoData.dateAdded || new Date().toISOString(),
      
      // Create the spaced repetition schedule
      reminders: [
        { day: 1, date: this.getDateForDay(0), completed: true },
        { day: 2, date: this.getDateForDay(1), completed: false },
        { day: 5, date: this.getDateForDay(4), completed: false },
        { day: 12, date: this.getDateForDay(11), completed: false },
        { day: 42, date: this.getDateForDay(41), completed: false }
      ],
      
      // Finished 30-day repeats after day 42 (see utils/schedule.js)
      completedRepeats: [],
      // false = "Don't show again"
      isActive: true
    };
    
    // Add to beginning of array
    this.videos.unshift(video);
    this.saveToStorage();
    return video;
  },

  // Update title, notes, url and/or isActive for a video
  updateVideoFields(id, fields) {
    const v = this.videos.find(function(x) { return x.id === id; });
    if (!v) return false;
    if (fields && typeof fields === 'object') {
      if (Object.prototype.hasOwnProperty.call(fields, 'title') && fields.title !== undefined) {
        v.title = fields.title;
      }
      if (Object.prototype.hasOwnProperty.call(fields, 'notes') && fields.notes !== undefined) {
        v.notes = fields.notes;
      }
      if (Object.prototype.hasOwnProperty.call(fields, 'url') && fields.url !== undefined) {
        v.url = fields.url;
      }
      if (typeof fields.isActive === 'boolean') {
        v.isActive = fields.isActive;
      }
      this.saveToStorage();
      return true;
    }
    return false;
  },
  
  // Calculate date for a specific day from now
  getDateForDay(daysFromNow) {
    const date = new Date();
    date.setDate(date.getDate() + daysFromNow);
    date.setHours(9, 0, 0, 0);
    return date.toISOString();
  },
  
  // Get videos that need review today
  getTodaysReminders() {
    const today = new Date();
    const reminders = [];
    
    this.videos.forEach(function(video) {
      getReviewsOn(video, today).forEach(function(review) {
        reminders.push(Object.assign({}, video, {
          currentReminder: review.reminder,
          reminderIndex: review.reminderIndex
        }));
      });
    });
    
    reminders.sort(function(a, b) {
      return Number(a.currentReminder.completed) - Number(b.currentReminder.completed);
    });
    
    return reminders;
  },
  
  // Toggle watched status
  toggleWatched(videoId, reminderIndex) {
    const video = this.videos.find(function(v) { return v.id === videoId; });
    if (!video) return false;
    
    const isCompleted = toggleReview(video, reminderIndex);
    this.saveToStorage();
    return isCompleted;
  },
  
  // Save to localStorage
  saveToStorage() {
    localStorage.setItem('videos', JSON.stringify(this.videos));
    // Tell the push server which days now have reviews due
    import('../utils/notifications')
      .then(function(mod) { mod.notificationManager.scheduleSyncPushState(); })
      .catch(function() {});
  },
  
  // Delete a video
  async deleteVideo(videoId) {
    const index = this.videos.findIndex(function(v) { return v.id === videoId; });
    if (index !== -1) {
      const video = this.videos[index];
      if (video.isFileUpload || video.hasFile) {
        try {
          const mod = await import('../utils/videoStorage');
          const videoFileStorage = mod.videoFileStorage;
          await videoFileStorage.deleteVideoFile(videoId);
        } catch (error) {
          console.log('No video file to delete or error:', error);
        }
      }
      
      this.videos.splice(index, 1);
      this.saveToStorage();
    }
  },
  
  // Get all videos
  getAllVideos() {
    return this.videos;
  },
  
  // Clear all data
  clearAllData() {
    this.videos = [];
    this.saveToStorage();
  },
  
  // Import videos
  importVideos(videosJson) {
    try {
      const imported = JSON.parse(videosJson);
      if (Array.isArray(imported)) {
        this.videos = imported;
        this.saveToStorage();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Import error:', error);
      return false;
    }
  },
  
  // Export videos
  exportVideos() {
    return JSON.stringify(this.videos, null, 2);
  }
});
