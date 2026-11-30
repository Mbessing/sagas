/** The Sagas symbol: a raven in flight, after Odin's ravens Huginn and Muninn (Thought and Memory), who fly out and bring the world's stories home. One colour (currentColor). */
export const RAVEN_PATH = "M16 6 17.3 8.6 17.7 11.2 22 11.4 27 10.4 31.4 10 29.6 12.2 31.4 12.9 29 14.2 30.4 15.4 27.4 15.8 28.2 17 23.6 17.2 19.6 17 18.3 19.6 20.8 24.8 16 28 11.2 24.8 13.7 19.6 12.4 17 8.4 17.2 3.8 17 4.6 15.8 1.6 15.4 3 14.2 0.6 12.9 2.4 12.2 0.6 10 5 10.4 10 11.4 14.3 11.2 14.7 8.6z";

export function RavenMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden focusable="false">
      <path d={RAVEN_PATH} fill="currentColor" />
    </svg>
  );
}
