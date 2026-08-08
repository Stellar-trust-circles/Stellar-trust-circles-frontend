import { useEffect, useState } from 'react';
import { getReflectorPrice, type ReflectorQuote } from '../lib/oracle';

const CURRENCIES = [
  { code: 'NGN', label: 'Naira (₦)' },
  { code: 'GHS', label: 'Cedi (₵)' },
  { code: 'KES', label: 'Shilling (KSh)' },
  { code: 'USDC', label: 'USDC ($)' },
] as const;

interface NGNDenominationProps {
  denominatedAmount: number;
  denomination: (typeof CURRENCIES)[number]['code'];
  onDenominationChange: (denom: (typeof CURRENCIES)[number]['code'], amount: number) => void;
}

export function NGNDenomination({
  denominatedAmount,
  denomination,
  onDenominationChange,
}: NGNDenominationProps) {
  const [quote, setQuote] = useState<ReflectorQuote | null>(null);
  const [usdcAmount, setUsdcAmount] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (denomination === 'USDC') {
      setUsdcAmount(denominatedAmount.toFixed(2));
      setQuote(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getReflectorPrice(denomination)
      .then((q) => {
        if (cancelled) return;
        setQuote(q);
        setUsdcAmount((denominatedAmount * q.rate).toFixed(2));
      })
      .catch(() => {
        if (!cancelled) setUsdcAmount(null);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [denomination, denominatedAmount]);

  return (
    <div className="rounded-xl bg-surface-container-low p-lg gap-md flex flex-col">
      <h3 className="font-semibold text-primary">Set the contribution amount</h3>
      <div className="flex gap-md">
        <input
          type="number"
          className="flex-1 rounded-lg border px-gutter py-2 font-mono"
          value={denominatedAmount}
          onChange={(e) => onDenominationChange(denomination, parseFloat(e.target.value) || 0)}
        />
        <select
          className="rounded-lg border px-gutter py-2"
          value={denomination}
          onChange={(e) =>
            onDenominationChange(e.target.value as (typeof CURRENCIES)[number]['code'], denominatedAmount)
          }
        >
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {denomination !== 'USDC' && (
        <div className="text-sm text-gray-600">
          {loading && 'Fetching live rate…'}
          {!loading && usdcAmount && (
            <>
              ≈ {usdcAmount} USDC per member, per cycle
              {quote?.stale && (
                <span className="ml-2 text-amber-700">
                  (rate may be stale — the contract will reject a stale quote at
                  contribution time)
                </span>
              )}
            </>
          )}
          {!loading && !usdcAmount && (
            <span className="text-red-600">Could not fetch a live {denomination}/USDC rate</span>
          )}
        </div>
      )}
    </div>
  );
}
