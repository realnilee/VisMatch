export type CoinPackage = {
  id: string;
  coins: number;
  price: number;      // ₽
  pricePerCoin: number;
  savings: number;    // ₽ saved vs buying 100s
  savingsPct: number; // %
  popular?: boolean;
  bestValue?: boolean;
};

// Base price per coin: 1₽/coin (100 package)
const BASE_PRICE_PER_COIN = 1.0;

function calcSavings(coins: number, price: number) {
  const full = coins * BASE_PRICE_PER_COIN;
  const savings = Math.round(full - price);
  const pct = Math.round((savings / full) * 100);
  return { savings: Math.max(0, savings), savingsPct: Math.max(0, pct) };
}

export const COIN_PACKAGES: CoinPackage[] = [
  {
    id: "coins_100",
    coins: 100,
    price: 100,
    pricePerCoin: 1.0,
    ...calcSavings(100, 100),
  },
  {
    id: "coins_250",
    coins: 250,
    price: 239,
    pricePerCoin: 0.956,
    ...calcSavings(250, 239),
  },
  {
    id: "coins_500",
    coins: 500,
    price: 449,
    pricePerCoin: 0.898,
    ...calcSavings(500, 449),
    popular: true,
  },
  {
    id: "coins_1000",
    coins: 1000,
    price: 849,
    pricePerCoin: 0.849,
    ...calcSavings(1000, 849),
  },
  {
    id: "coins_2500",
    coins: 2500,
    price: 1999,
    pricePerCoin: 0.8,
    ...calcSavings(2500, 1999),
  },
  {
    id: "coins_5000",
    coins: 5000,
    price: 3700,
    pricePerCoin: 0.74,
    ...calcSavings(5000, 3700),
    bestValue: true,
  },
];

export function getPackageById(id: string): CoinPackage | undefined {
  return COIN_PACKAGES.find((p) => p.id === id);
}

export function formatCoins(n: number): string {
  return n.toLocaleString("ru-RU");
}
