// Notification toast centrée en haut de l'écran
export function NotificationToast({ message, visible }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-28 sm:top-16 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100%-1.5rem)] text-center glass-panel rounded-full px-4 py-1.5 text-xs font-medium text-amber-200 pointer-events-none transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {message}
    </div>
  );
}
