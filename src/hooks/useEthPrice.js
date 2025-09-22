import { useEffect, useRef, useState } from 'react';

const API_BASE = process.env.REACT_APP_API_URL || '';

export default function useEthPrice(pollInterval = 10000) {
  const [state, setState] = useState({ price: null, lastUpdated: null, up: null, loading: true, error: null });
  const abortRef = useRef(null);

  useEffect(() => {
    let mounted = true;

    const fetchPrice = async () => {
      try {
        abortRef.current?.abort();
        abortRef.current = new AbortController();
        const res = await fetch(`${API_BASE}/api/eth-price`, { signal: abortRef.current.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const j = await res.json();
        console.log("[useEthPrice] response:", j);
        if (!mounted) return;
        setState({ price: j.price, lastUpdated: j.lastUpdated, up: j.up, loading: false, error: null });
      } catch (e) {
        if (e.name === 'AbortError') return;
        console.error('useEthPrice fetch error', e);
        if (mounted) setState(s => ({ ...s, loading: false, error: e.message }));
      }
    };

    fetchPrice();
    const id = setInterval(fetchPrice, pollInterval);

    return () => {
      mounted = false;
      clearInterval(id);
      abortRef.current?.abort();
    };
  }, [pollInterval]);

  return state;
}