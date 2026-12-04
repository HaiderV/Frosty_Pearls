import { useEffect, useState } from 'react';

const ANNOUNCEMENT_MESSAGES = [
  'Welcome to Frosty Pearls — a little sweetness, happiness, and joy in every scoop!',
  'Every visit is a chance to make a sweet memory.',
  'Find a little moment of joy at Frosty Pearls.',
  'Sweeten your day with a treat you love.',
  'Explore the menu and discover something delightful.',
  'Sharing a sweet treat makes any moment brighter.',
];

export default function AnnouncementBar() {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setMessageIndex((currentIndex) => (currentIndex + 1) % ANNOUNCEMENT_MESSAGES.length);
    }, 7000);

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <div
      role="region"
      aria-label="Announcement"
      aria-live="off"
      className="border-b border-honey-deep/30 bg-honey text-ink"
    >
      <div className="mx-auto flex min-h-[34px] max-w-7xl items-center justify-center gap-2 px-4 py-1 sm:px-6 lg:px-8">
        
        <div className="flex min-w-0 min-h-10 items-center overflow-hidden sm:min-h-5">
          <p
            key={messageIndex}
            className="announcement-message-enter min-w-0 text-center text-[12px] font-medium leading-4 sm:text-[13px] sm:leading-5"
          >
            {ANNOUNCEMENT_MESSAGES[messageIndex]}
          </p>
        </div>
      </div>
    </div>
  );
}
