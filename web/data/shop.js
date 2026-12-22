// The Shipwright, the shop in port. Skua owns these numbers (docs/RULES.md,
// section 6 and "Starting values").
export const shop = {
  offers: 4,                                                       // SHOP-1
  price: { newWeapon: 40, weaponLevel: 25, newCrew: 30, crewLevel: 20 }, // SHOP-2
  portPriceMult: [1, 1.25],                                        // SHOP-2: the first port, the second
  rerollBase: 5,                                                   // SHOP-5: gold
  rerollsPerPort: 1,                                               // SHOP-5: the owner, 2026-12-22
  buysPerPort: 4,                                                  // SHOP-7: the owner, 2026-12-22
  repairHull: 10,                                                  // SHOP-6
  repairPrice: 5,                                                  // SHOP-6
};
