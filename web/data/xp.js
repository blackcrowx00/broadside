// XP, gems, coins and pickups. Skua owns these numbers (docs/RULES.md, "Starting values").
export const xp = {
  first: 3,   // balance pass 1 (2026-12-21): was 6, 4, 0.35; level 6 by about 1:00 (RULES Balance targets)
  growth: 1,
  curve: 0.3,
};

export const gems = {
  value: { small: 1, medium: 5, large: 25 },
  max: 400,
};

export const coins = {
  max: 200,
};

export const pickup = {
  flySpeedPxPerSec: 240,
};
