import { runBars } from './vendor/makefun-bars.ts';

const closes: bigint[] = [];
let entryClose: bigint | null = null;
let prevSma60: bigint | null = null;

await runBars({
  onBatch(state) {
    const close = state.close('CBBTC');
    if (close === null) return [];

    closes.push(close);
    if (closes.length > 61) {
      closes.shift();
    }

    if (closes.length < 60 || state.warmingUp) {
      if (closes.length >= 60) {
        const last60 = closes.slice(-60);
        let sum = 0n;
        for (const c of last60) sum += c;
        prevSma60 = sum / 60n;
      }
      return [];
    }

    const last60 = closes.slice(-60);
    let sum = 0n;
    let high60 = 0n;
    for (const c of last60) {
      sum += c;
      if (c > high60) high60 = c;
    }
    const currentSma60 = sum / 60n;
    const rising = prevSma60 !== null && currentSma60 > prevSma60;
    const falling = prevSma60 !== null && currentSma60 < prevSma60;

    const pos = state.positions.get('CBBTC');
    const qty = pos?.qty ?? 0n;
    const isFlat = qty === 0n;

    const orders: { side: 'buy' | 'sell'; symbol: string; notional_quote_units?: bigint; qty?: bigint; max_slippage_bps: number }[] = [];

    if (isFlat) {
      // Entry: current close at least 40 bps below 60-bar high AND SMA(60) is rising
      const dipCondition = close * 10000n <= high60 * 9960n;
      if (dipCondition && rising) {
        const cash = state.cash;
        const chunkUsdc = 100_000_000n; // $100 in micro-USDC
        if (cash >= chunkUsdc) {
          const numOrders = Number(cash / chunkUsdc);
          const count = numOrders > 16 ? 16 : numOrders;
          for (let i = 0; i < count; i++) {
            orders.push({
              side: 'buy',
              symbol: 'CBBTC',
              notional_quote_units: chunkUsdc,
              max_slippage_bps: 100,
            });
          }
          entryClose = close;
        }
      }
    } else {
      // Exit: sell entire position when close >= entryClose + 55bps, or close <= entryClose - 100bps, or SMA(60) falling
      const takeProfit = entryClose !== null && close * 10000n >= entryClose * 10055n;
      const stopLoss = entryClose !== null && close * 10000n <= entryClose * 9900n;
      const trendReversal = falling;

      if (takeProfit || stopLoss || trendReversal) {
        if (qty < 10n) {
          orders.push({
            side: 'sell',
            symbol: 'CBBTC',
            qty,
            max_slippage_bps: 100,
          });
        } else {
          const chunk = qty / 10n;
          let remaining = qty;
          for (let i = 0; i < 10; i++) {
            const isLast = (i === 9);
            const q = isLast ? remaining : chunk;
            if (q > 0n) {
              orders.push({
                side: 'sell',
                symbol: 'CBBTC',
                qty: q,
                max_slippage_bps: 100,
              });
              remaining -= q;
            }
          }
        }
        entryClose = null;
      }
    }

    prevSma60 = currentSma60;
    return orders;
  },
});
