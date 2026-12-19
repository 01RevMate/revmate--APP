/** RevMate Team's picture in chats: the app icon in a circle. */
export function TeamAvatar({ className = "size-9" }: { className?: string }) {
  return (
    <img
      src="/icon-192.png"
      alt=""
      className={`shrink-0 rounded-full bg-neutral-900 object-cover ${className}`}
    />
  );
}
