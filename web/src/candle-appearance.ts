import type { Candle } from './types';

type CandleTiming = Pick<Candle, 'status' | 'startsAt' | 'endsAt'>;

export function candleAppearance(candle: CandleTiming, now: number) {
  const ended = candle.status === 'ended' || (candle.status === 'active' && candle.endsAt !== null && now >= candle.endsAt);
  const lit = candle.status === 'active' && !ended;
  let heightRatio = ended ? .1 : 1;
  if (lit && candle.startsAt !== null && candle.endsAt !== null && candle.endsAt > candle.startsAt) {
    const remaining = Math.max(0, Math.min(1, (candle.endsAt - now) / (candle.endsAt - candle.startsAt)));
    heightRatio = .1 + .9 * remaining;
  }
  return { ended, lit, heightRatio };
}
