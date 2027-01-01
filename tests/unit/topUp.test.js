const { createCafeService } = require('../../src/cafeteria/cafeService');

// Fabrique un service branché sur de faux objets (doubles).
// card = la carte que la fausse base renvoie, ou null si elle n'existe pas.
function setup(card = null) {
  const repository = {
    findCard: jest.fn().mockResolvedValue(card),
    saveCard: jest.fn().mockResolvedValue(),
  };
  const mailer = { send: jest.fn().mockResolvedValue() };
  const service = createCafeService({ repository, mailer });
  return { service, repository, mailer };
}

describe('RG-02 Recharge', () => {
  test('ajoute le montant au solde existant', async () => {
    // Arrange : une carte avec 10 TND (1000 centimes)
    const { service, repository } = setup({ email: 'sara@test.tn', balanceCents: 1000, promoUsed: false });

    // Act
    const result = await service.topUp({ email: 'sara@test.tn', amount: 10 });

    // Assert
    expect(result).toEqual({ email: 'sara@test.tn', balance: 20 });
    expect(repository.saveCard).toHaveBeenCalledWith({ email: 'sara@test.tn', balanceCents: 2000, promoUsed: false });
  });

  test('refuse un montant de 21 TND (400)', async () => {
    const { service, repository } = setup();

    await expect(service.topUp({ email: 'sara@test.tn', amount: 21 })).rejects.toMatchObject({ status: 400 });
    expect(repository.saveCard).not.toHaveBeenCalled();
  });

  test('refuse un montant de 4 TND (400)', async () => {
    const { service, repository } = setup();

    await expect(service.topUp({ email: 'sara@test.tn', amount: 4 })).rejects.toMatchObject({ status: 400 });
    expect(repository.saveCard).not.toHaveBeenCalled();
  });

  test('accepte un montant de 5 TND (minimum inclus)', async () => {
    const { service } = setup();

    const result = await service.topUp({ email: 'sara@test.tn', amount: 5 });

    expect(result).toEqual({ email: 'sara@test.tn', balance: 5 });
  });

  test('accepte un montant de 20 TND (maximum inclus)', async () => {
    const { service } = setup();

    const result = await service.topUp({ email: 'sara@test.tn', amount: 20 });

    expect(result).toEqual({ email: 'sara@test.tn', balance: 20 });
  });

  test('accepte une recharge qui amène le solde à exactement 50 TND', async () => {
    const { service } = setup({ email: 'sara@test.tn', balanceCents: 4000, promoUsed: false });

    const result = await service.topUp({ email: 'sara@test.tn', amount: 10 });

    expect(result).toEqual({ email: 'sara@test.tn', balance: 50 });
  });
});