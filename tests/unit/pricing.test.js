const { computeTotal } = require('../../src/domain/pricing');

// Les prix du menu, en centimes
const pizza = (quantity) => ({ type: 'plat', priceCents: 650, quantity });
const cafe = (quantity) => ({ type: 'boisson', priceCents: 150, quantity });

describe('RG-05 Formule café', () => {
  test('une pizza seule coûte 6,50 TND', () => {
    expect(computeTotal({ lines: [pizza(1)], promoApplied: false }).total).toBe(650);
  });

  test('deux cafés sans plat sont payés tous les deux', () => {
    expect(computeTotal({ lines: [cafe(2)], promoApplied: false }).total).toBe(300);
  });

  test('avec un plat, le café est offert', () => {
    expect(computeTotal({ lines: [pizza(1), cafe(1)], promoApplied: false }).total).toBe(650);
  });

  test('avec un plat et deux cafés, seul le premier café est offert', () => {
    expect(computeTotal({ lines: [pizza(1), cafe(2)], promoApplied: false }).total).toBe(800);
  });
});

describe('RG-06 Code promo', () => {
  test('les 10 % sont calculés après la formule café', () => {
    expect(computeTotal({ lines: [pizza(1), cafe(1)], promoApplied: true }).total).toBe(585);
  });
});