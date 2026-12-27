// When to try again something that failed: after `first` seconds, then twice as long each time, up to `most`. Pure.
export function createRetry(first, most) {
  const fails = {}, next = {};
  return {
    may: (id, sec) => !(sec < next[id]),
    failed(id, sec) { fails[id] = (fails[id] || 0) + 1; next[id] = sec + Math.min(most, first * 2 ** (fails[id] - 1)); },
  };
}
