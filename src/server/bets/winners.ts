export type Winner = {
  mask: string;
  amount: number; // Minor units (pesewas) so money() formats them as 1,500.00 - 50,000.00
  currency: "GHS";
  at: string;
  sport: "Sports";
};

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomHighAmount(): number {
  const roll = Math.random();

  if (roll < 0.25) {
    return randomInt(150000, 399999);    // 1,500.00 - 3,999.99
  } else if (roll < 0.65) {
    return randomInt(400000, 1499999);   // 4,000.00 - 14,999.99
  } else if (roll < 0.92) {
    return randomInt(1500000, 2999999);  // 15,000.00 - 29,999.99
  } else {
    return randomInt(3000000, 5000000);  // 30,000.00 - 50,000.00
  }
}

export async function recentWinners(limit = 10): Promise<Winner[]> {
  const now = Date.now();

  return Array.from({ length: Math.max(0, limit) }, () => ({
    mask: "*********" + randomInt(0, 9),
    amount: randomHighAmount(),
    currency: "GHS" as const,
    at: new Date(now - randomInt(1, 34) * 60_000).toISOString(), // 1 to 34 minutes ago
    sport: "Sports" as const,
  })).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}