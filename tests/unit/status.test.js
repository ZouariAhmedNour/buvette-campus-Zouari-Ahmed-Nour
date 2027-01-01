const { createCafeService } = require('../../src/cafeteria/cafeService');

function setup(order) {
  const repository = {
    findOrder: jest.fn().mockResolvedValue(order),
    setStatus: jest.fn().mockResolvedValue(),
    cancelOrder: jest.fn().mockResolvedValue(),
  };
  const mailer = { send: jest.fn() };
  return { service: createCafeService({ repository, mailer }), repository };
}

describe('RG-09 Statut', () => {
  test('passe une commande en préparation à servie', async () => {
    const { service, repository } = setup({ id: 1, status: 'preparing', totalCents: 650 });

    await expect(service.serveOrder({ id: 1 })).resolves.toEqual({ id: 1, status: 'served' });
    expect(repository.setStatus).toHaveBeenCalledWith(1, 'served');
  });

  test('refuse de servir une commande annulée (409)', async () => {
    const { service } = setup({ id: 1, status: 'cancelled', totalCents: 650 });

    await expect(service.serveOrder({ id: 1 })).rejects.toMatchObject({ status: 409 });
  });
});

describe('RG-10 Annulation', () => {
  test('rembourse le montant payé', async () => {
    const { service } = setup({ id: 1, status: 'preparing', totalCents: 650 });

    await expect(service.cancelOrder({ id: 1 })).resolves.toEqual({ id: 1, status: 'cancelled', refund: 6.5 });
  });

  test('refuse d\'annuler une commande servie (409)', async () => {
    const { service, repository } = setup({ id: 1, status: 'served', totalCents: 650 });

    await expect(service.cancelOrder({ id: 1 })).rejects.toMatchObject({ status: 409 });
    expect(repository.cancelOrder).not.toHaveBeenCalled();
  });

  test('refuse une commande inconnue (404)', async () => {
    const { service } = setup(null);

    await expect(service.cancelOrder({ id: 99 })).rejects.toMatchObject({ status: 404 });
  });
});