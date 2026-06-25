export const COUNTRIES = [
  { emojis: "🗼🥐", answer: "франция", aliases: ["france", "франция"] },
  { emojis: "🍕🛵", answer: "италия", aliases: ["italy", "италия"] },
  { emojis: "🍣⛩️", answer: "япония", aliases: ["japan", "япония"] },
  { emojis: "🌮🌵", answer: "мексика", aliases: ["mexico", "мексика"] },
  { emojis: "🦘🏜️", answer: "австралия", aliases: ["australia", "австралия"] },
  { emojis: "🐼🏯", answer: "китай", aliases: ["china", "китай"] },
  { emojis: "🕌🐪", answer: "египет", aliases: ["egypt", "египет"] },
  { emojis: "🎭⚽", answer: "бразилия", aliases: ["brazil", "бразилия"] },
  { emojis: "🍺🍀", answer: "ирландия", aliases: ["ireland", "ирландия"] },
  { emojis: "🧀⛷️", answer: "швейцария", aliases: ["switzerland", "швейцария"] },
  { emojis: "🌷🚲", answer: "нидерланды", aliases: ["netherlands", "голландия", "нидерланды"] },
  { emojis: "🦌❄️", answer: "канада", aliases: ["canada", "канада"] },
  { emojis: "🏰🍺", answer: "германия", aliases: ["germany", "германия"] },
  { emojis: "🫖👑", answer: "великобритания", aliases: ["uk", "britain", "англия", "великобритания", "британия"] },
  { emojis: "🕌🌶️", answer: "индия", aliases: ["india", "индия"] },
  { emojis: "🐻‍❄️🪆", answer: "россия", aliases: ["russia", "россия", "рф"] },
  { emojis: "🌴🏝️", answer: "таиланд", aliases: ["thailand", "таиланд"] },
  { emojis: "🎎🍜", answer: "корея", aliases: ["korea", "south korea", "корея", "южная корея"] },
  { emojis: "🏔️🧀", answer: "испания", aliases: ["spain", "испания"] },
  { emojis: "🦙⛰️", answer: "перу", aliases: ["peru", "перу"] },
  { emojis: "🎺💃", answer: "куба", aliases: ["cuba", "куба"] },
  { emojis: "🫒🏛️", answer: "греция", aliases: ["greece", "греция"] },
  { emojis: "🌋🧊", answer: "исландия", aliases: ["iceland", "исландия"] },
  { emojis: "🦁🌍", answer: "кения", aliases: ["kenya", "кения"] },
];

export function pickRandomCountries(count) {
  const shuffled = [...COUNTRIES].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function checkCountryAnswer(country, text) {
  const normalized = text.trim().toLowerCase();
  return country.aliases.some((alias) => alias === normalized);
}
