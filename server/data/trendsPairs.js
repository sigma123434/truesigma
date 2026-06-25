/** Пары для игры «что гуглили чаще» — winner проверен через Google Trends */
export const TRENDS_PAIRS = [
  { termA: "iPhone", termB: "Samsung", winner: "A" },
  { termA: "Netflix", termB: "Disney+", winner: "A" },
  { termA: "Python", termB: "JavaScript", winner: "B" },
  { termA: "Bitcoin", termB: "Ethereum", winner: "A" },
  { termA: "ChatGPT", termB: "Gemini", winner: "A" },
  { termA: "Pizza", termB: "Sushi", winner: "A" },
  { termA: "Coffee", termB: "Tea", winner: "A" },
  { termA: "Football", termB: "Basketball", winner: "A" },
  { termA: "Tesla", termB: "Toyota", winner: "B" },
  { termA: "Instagram", termB: "TikTok", winner: "A" },
  { termA: "Marvel", termB: "DC", winner: "A" },
  { termA: "Cat", termB: "Dog", winner: "B" },
  { termA: "Summer", termB: "Winter", winner: "A" },
  { termA: "Harry Potter", termB: "Lord of the Rings", winner: "A" },
  { termA: "Spotify", termB: "Apple Music", winner: "A" },
  { termA: "PlayStation", termB: "Xbox", winner: "A" },
  { termA: "Amazon", termB: "eBay", winner: "A" },
  { termA: "YouTube", termB: "Twitch", winner: "A" },
  { termA: "Pasta", termB: "Ramen", winner: "A" },
  { termA: "Star Wars", termB: "Star Trek", winner: "A" },
];

export function pickRandomTrendsPairs(count) {
  const shuffled = [...TRENDS_PAIRS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
