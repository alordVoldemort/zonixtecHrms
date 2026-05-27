/**
 * GlobalChatPoller
 *
 * Runs silently in the background on every panel.
 * Every 7 seconds it checks the server for the total unread message count.
 * When the count increases (a new message arrived), it:
 *   1. Updates the chat notification store (badge on sidebar + header)
 *   2. Plays the "tun" notification sound
 *
 * When the user is on the chat page, ChatPage clears the store on mount
 * so counts reset correctly.
 */
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { chatService } from '../../services/chatService';
import { useChatNotificationStore } from '../../store/chatNotificationStore';
import { playMessageSound } from '../../utils/messageSound';

const POLL_INTERVAL_MS = 3000;

// Paths that are considered the "chat page" — suppress sound there since
// ChatPage itself handles sound for the open conversation
const CHAT_PAGE_PATHS = ['/chat'];

const GlobalChatPoller = () => {
  const location = useLocation();
  const { setUnreadMessageCount } = useChatNotificationStore();
  const prevCountRef = useRef<number | null>(null);

  const isOnChatPage = CHAT_PAGE_PATHS.some((p) =>
    location.pathname.endsWith(p)
  );

  useEffect(() => {
    let cancelled = false;

    const poll = async () => {
      if (cancelled) return;
      try {
        const count = await chatService.getUnreadCount();

        if (cancelled) return;

        // On the chat page, always keep the badge cleared
        if (isOnChatPage) {
          setUnreadMessageCount(0);
          prevCountRef.current = 0;
        } else {
          // Play sound only when count genuinely increased
          if (
            prevCountRef.current !== null &&
            count > prevCountRef.current
          ) {
            playMessageSound();
          }
          setUnreadMessageCount(count);
          prevCountRef.current = count;
        }
      } catch {
        // Network error — skip silently
      }
    };

    // Run immediately, then on interval
    poll();
    const timer = setInterval(poll, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [isOnChatPage, setUnreadMessageCount]);

  return null; // Renders nothing
};

export default GlobalChatPoller;
