import { create } from 'zustand';

interface ChatNotificationStore {
  unreadMessageCount: number;
  setUnreadMessageCount: (count: number) => void;
  incrementUnread: () => void;
  clearUnread: () => void;
}

export const useChatNotificationStore = create<ChatNotificationStore>((set) => ({
  unreadMessageCount: 0,

  setUnreadMessageCount: (count) => set({ unreadMessageCount: count }),

  incrementUnread: () =>
    set((state) => ({ unreadMessageCount: state.unreadMessageCount + 1 })),

  clearUnread: () => set({ unreadMessageCount: 0 }),
}));
