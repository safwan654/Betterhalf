const DAILY_IDEAS = [
  "Send a voice note instead of a text today.",
  "Share one thing you're proud of them for.",
  "Make a dua for each other, and tell them what you asked for.",
  "Send a photo of something that made you smile today.",
  "Tell them about the moment you knew they were the one.",
  "Plan your next meal together, even if it's over a video call.",
  "Ask how their day really went, and just listen.",
  "Send a song that reminds you of them.",
  "Say thank you for one small thing they did this week.",
  "Write down one place you want to visit together.",
  "Read a page of Quran together tonight.",
  "Send an old photo of the two of you.",
  "Tell them your favourite thing about their smile.",
  "Pick a film to watch together this week.",
];

export function getDailyIdea(date: Date = new Date()): string {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return DAILY_IDEAS[day % DAILY_IDEAS.length];
}
