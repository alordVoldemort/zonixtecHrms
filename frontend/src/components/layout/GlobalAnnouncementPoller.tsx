/**
 * GlobalAnnouncementPoller
 *
 * Polls the announcements list every 30 seconds.
 * When a new announcement arrives (higher id than last seen), it:
 *   1. Increments the unread count in the store (drives the bell badge)
 *   2. Plays the announcement "ding-dong" sound
 *
 * On first mount it silently sets the baseline so no false positives fire
 * for existing announcements the user has already seen.
 *
 * When the user is on an announcements page, the badge is cleared automatically.
 */
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { announcementService } from '../../services/announcementService';
import { useAnnouncementNotificationStore } from '../../store/announcementNotificationStore';
import { playAnnouncementSound } from '../../utils/messageSound';

const POLL_INTERVAL_MS = 12_000;

const ANNOUNCEMENT_PAGE_FRAGMENTS = ['/announcements'];

const GlobalAnnouncementPoller = () => {
  const location = useLocation();
  const { lastSeenAnnouncementId, incrementUnread, clearUnread, initLastSeen } =
    useAnnouncementNotificationStore();

  const isInitialised = useRef(false);
  const lastSeenRef = useRef<number | null>(lastSeenAnnouncementId);

  const isOnAnnouncementPage = ANNOUNCEMENT_PAGE_FRAGMENTS.some((frag) =>
    location.pathname.includes(frag)
  );

  // Keep ref in sync with store value
  useEffect(() => {
    lastSeenRef.current = lastSeenAnnouncementId;
  }, [lastSeenAnnouncementId]);

  // Clear badge while on announcements page
  useEffect(() => {
    if (isOnAnnouncementPage) {
      clearUnread();
    }
  }, [isOnAnnouncementPage, clearUnread]);

  useEffect(() => {
    let cancelled = false;

    const poll = async () => {
      if (cancelled) return;
      try {
        const res = await announcementService.getAll();
        if (cancelled) return;

        const list = Array.isArray(res?.data) ? res.data : [];
        if (list.length === 0) return;

        // Highest id = most recent announcement
        const latestId = Math.max(...list.map((a) => a.id));

        if (!isInitialised.current) {
          // First poll — set baseline, no sound
          isInitialised.current = true;
          if (lastSeenRef.current === null) {
            initLastSeen(latestId);
            lastSeenRef.current = latestId;
          }
          return;
        }

        const prev = lastSeenRef.current ?? 0;

        if (latestId > prev) {
          // How many new announcements arrived since last check
          const newCount = list.filter((a) => a.id > prev).length;
          for (let i = 0; i < newCount; i++) {
            incrementUnread(latestId);
          }

          // Only play sound when NOT on an announcement page
          if (!isOnAnnouncementPage) {
            playAnnouncementSound();
          }

          lastSeenRef.current = latestId;
        }
      } catch {
        // Network error — skip silently
      }
    };

    poll();
    const timer = setInterval(poll, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
};

export default GlobalAnnouncementPoller;
