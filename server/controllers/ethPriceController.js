require('dotenv').config();
const CACHE_MS = Number(process.env.ETH_PRICE_CACHE_MS || 6000);

let cached = null;

async function fetchRealEthPrice() {
  const url = 'https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed fetching price from CoinGecko');
  const json = await res.json();
  if (!json.ethereum || !json.ethereum.usd) throw new Error('Invalid response from price provider');
  return Number(json.ethereum.usd);
}

function simulateNextPrice(prevPrice) {
  const pct = Math.random() * 0.02;
  const sign = Math.random() < 0.5 ? -1 : 1;
  const newPrice = +(prevPrice * (1 + sign * pct)).toFixed(2);
  return { price: newPrice, up: newPrice > prevPrice };
}

exports.getEthPrice = async (req, res) => {
  try {
    const now = Date.now();
    if (cached && (now - cached.ts) < CACHE_MS) {
      return res.json({ price: cached.price, lastUpdated: cached.lastUpdated, up: cached.up });
    }

    let basePrice;
    if (!cached) {
      basePrice = await fetchRealEthPrice();
    } else {
      basePrice = cached.price;
    }

    const next = simulateNextPrice(basePrice);
    cached = {
      price: next.price,
      up: next.up,
      lastUpdated: new Date().toISOString(),
      ts: now
    };

    return res.json({ price: cached.price, lastUpdated: cached.lastUpdated, up: cached.up });
  } catch (err) {
    console.error('eth-price error:', err);
    if (cached) {
      return res.json({ price: cached.price, lastUpdated: cached.lastUpdated, up: cached.up });
    }
    return res.status(500).json({ error: 'Unable to fetch ETH price' });
  }
};