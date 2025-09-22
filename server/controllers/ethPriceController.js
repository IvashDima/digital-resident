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
  return +(prevPrice * (1 + sign * pct)).toFixed(2);
}

exports.getEthPrice = async (req, res) => {
  try {
    const now = Date.now();
    if (cached && (now - cached.ts) < CACHE_MS) {
      return res.json(cached);
    }

    const previousPrice = cached ? cached.price : null;
    const basePrice = previousPrice ?? (await fetchRealEthPrice());

    const newPrice = simulateNextPrice(basePrice);
    const up = previousPrice == null ? null : (newPrice > previousPrice);

    cached = {
      price: newPrice,
      up,
      lastUpdated: new Date().toISOString(),
      ts: now
    };

    console.log('[ETH API] prevPrice=', previousPrice, 'newPrice=', newPrice, 'up=', up);

    return res.json(cached);
  } catch (err) {
    console.error('eth-price error:', err);
    if (cached) {
      return res.json(cached);
    }
    return res.status(500).json({ error: 'Unable to fetch ETH price' });
  }
};