import { create } from 'zustand';

const STORAGE_KEY = 'lastSeenAnnouncementId';

function getPersistedLastSeen(): number | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v ? Number(v) : null;
  } catch {
    return null;
  }
}

function persistLastSeen(id: number) {
  try {
    localStorage.setItem(STORAGE_KEY, String(id));
  } catch { /* ignore */ }
}

interface AnnouncementNotificationStore {
  unreadAnnouncementCount: number;
  lastSeenAnnouncementId: number | null;
  incrementUnread: (newHighestId: number) => void;
  clearUnread: () => void;
  initLastSeen: (id: number) => void;
}

export const useAnnouncementNotificationStore = create<AnnouncementNotificationStore>((set) => ({
  unreadAnnouncementCount: 0,
  lastSeenAnnouncementId: getPersistedLastSeen(),

  incrementUnread: (newHighestId) => {
    persistLastSeen(newHighestId);
    set((state) => ({
      unreadAnnouncementCount: state.unreadAnnouncementCount + 1,
      lastSeenAnnouncementId: newHighestId,
    }));
  },

  clearUnread: () => set({ unreadAnnouncementCount: 0 }),

  // Called on first load to set baseline without triggering sound
  initLastSeen: (id) => {
    persistLastSeen(id);
    set({ lastSeenAnnouncementId: id });
  },
}));
