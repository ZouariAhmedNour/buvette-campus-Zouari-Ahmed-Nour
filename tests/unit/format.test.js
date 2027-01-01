const { receiptText } = require('../../src/domain/format');

describe('RG-08 Texte du reçu', () => {
  test('contient le total et le solde avec 2 décimales', () => {
    const text = receiptText({ totalCents: 585, balanceCents: 1000 });

    expect(text).toContain('Total payé : 5.85 TND');
    expect(text).toContain('10.00 TND');
  });

  test('signale un solde faible à 4,99 TND', () => {
    expect(receiptText({ totalCents: 400, balanceCents: 499 })).toContain('Solde faible');
  });

  test('ne signale rien à exactement 5 TND', () => {
    expect(receiptText({ totalCents: 400, balanceCents: 500 })).not.toContain('Solde faible');
  });
});