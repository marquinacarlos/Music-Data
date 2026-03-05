import { getUserIDs, getListenEvents, getSong } from "./data.js";

export function getMostFrequent(items, keyFn, weightFn) {
  const totals = new Map();
  for (const item of items) {
    const key = keyFn(item);
    totals.set(key, (totals.get(key) || 0) + weightFn(item));
  }
  let bestKey = null;
  let bestTotal = 0;
  for (const [key, total] of totals) {
    if (total > bestTotal) {
      bestKey = key;
      bestTotal = total;
    }
  }
  return bestKey;
}
