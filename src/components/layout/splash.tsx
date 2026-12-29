/** Shown for the moment it takes the app to start. Also in the page itself, so it appears before any code runs. */
export default function Splash() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center" role="status" aria-label="Opening BetterHalf">
      <span aria-hidden className="heart-beat text-6xl">💗</span>
    </div>
  );
}
