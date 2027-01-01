const { createCafeService } = require('../../src/cafeteria/cafeService');

const EMAIL = 'sara@test.tn';
const PIZZA = 2;
const CAFE = 4;

// Un faux menu : seuls les plats utiles aux tests
const DISHES = {
  [PIZZA]: { id: PIZZA, type: 'plat', priceCents: 650, stock: 10 },
  [CAFE]: { id: CAFE, type: 'boisson', priceCents: 150, stock: 50 },
};

function setup({ balanceCents = 5000, promoUsed = false, cardExists = true, stock } = {}) {
  const card = cardExists ? { email: EMAIL, balanceCents, promoUsed } : null;
  const repository = {
    findCard: jest.fn().mockResolvedValue(card),
    findDish: jest.fn(async (id) => {
      const dish = DISHES[id];
      return dish ? { ...dish, stock: stock ?? dish.stock } : null;
    }),
    placeOrder: jest.fn().mockResolvedValue({ id: 7 }),
  };
  const mailer = { send: jest.fn().mockResolvedValue() };
  return { service: createCafeService({ repository, mailer }), repository, mailer };
}

describe('RG-01 E-mail et carte', () => {
  test('met l\'e-mail en minuscules', async () => {
    const { service, repository } = setup();

    await service.getCard({ email: 'Sara@Test.tn' });

    expect(repository.findCard).toHaveBeenCalledWith(EMAIL);
  });

  test('refuse un e-mail sans @ (400)', async () => {
    const { service } = setup();

    await expect(service.getCard({ email: 'sara' })).rejects.toMatchObject({ status: 400 });
  });

  test('refuse une carte inconnue (404)', async () => {
    const { service } = setup({ cardExists: false });

    await expect(service.getCard({ email: EMAIL })).rejects.toMatchObject({ status: 404 });
  });
});

describe('RG-03 Commande', () => {
  test('refuse une commande vide (400)', async () => {
    const { service } = setup();

    await expect(service.placeOrder({ email: EMAIL, items: [] })).rejects.toMatchObject({ status: 400 });
  });

  test('accepte 5 articles', async () => {
    const { service } = setup();

    const result = await service.placeOrder({ email: EMAIL, items: [{ dishId: CAFE, quantity: 5 }] });

    expect(result).toMatchObject({ id: 7, total: 7.5, status: 'preparing' });
  });

  test('refuse 6 articles (400)', async () => {
    const { service, repository } = setup();

    await expect(service.placeOrder({ email: EMAIL, items: [{ dishId: CAFE, quantity: 6 }] }))
      .rejects.toMatchObject({ status: 400 });
    expect(repository.placeOrder).not.toHaveBeenCalled();
  });
});

describe('RG-04 Stock', () => {
  test('accepte une quantité égale au stock', async () => {
    const { service } = setup({ stock: 2 });

    const result = await service.placeOrder({ email: EMAIL, items: [{ dishId: PIZZA, quantity: 2 }] });

    expect(result.total).toBe(13);
  });

  test('refuse une quantité supérieure au stock (409)', async () => {
    const { service } = setup({ stock: 2 });

    await expect(service.placeOrder({ email: EMAIL, items: [{ dishId: PIZZA, quantity: 3 }] }))
      .rejects.toMatchObject({ status: 409 });
  });

  test('refuse un plat inconnu (404)', async () => {
    const { service } = setup();

    await expect(service.placeOrder({ email: EMAIL, items: [{ dishId: 99, quantity: 1 }] }))
      .rejects.toMatchObject({ status: 404 });
  });
});

describe('RG-06 Code promo', () => {
  test('refuse un code déjà utilisé (400)', async () => {
    const { service } = setup({ promoUsed: true });

    await expect(service.placeOrder({ email: EMAIL, items: [{ dishId: PIZZA, quantity: 1 }], promoCode: 'ETU10' }))
      .rejects.toMatchObject({ status: 400 });
  });
});

describe('RG-07 Paiement', () => {
  test('accepte un solde exactement égal au total', async () => {
    const { service } = setup({ balanceCents: 650 });

    const result = await service.placeOrder({ email: EMAIL, items: [{ dishId: PIZZA, quantity: 1 }] });

    expect(result.total).toBe(6.5);
  });

  test('refuse un solde insuffisant sans rien débiter (409)', async () => {
    const { service, repository } = setup({ balanceCents: 649 });

    await expect(service.placeOrder({ email: EMAIL, items: [{ dishId: PIZZA, quantity: 1 }] }))
      .rejects.toMatchObject({ status: 409 });
    expect(repository.placeOrder).not.toHaveBeenCalled();
  });
});

describe('RG-08 Reçu', () => {
  test('envoie le total réellement payé, café offert déduit', async () => {
    const { service, mailer } = setup();

    await service.placeOrder({
      email: EMAIL,
      items: [{ dishId: PIZZA, quantity: 1 }, { dishId: CAFE, quantity: 1 }],
    });

    expect(mailer.send).toHaveBeenCalledWith({
      to: EMAIL,
      subject: 'Commande 7 confirmée',
      text: expect.stringContaining('Total payé : 6.50 TND'),
    });
  });

  test('indique emailSent: false si l\'envoi échoue', async () => {
    const { service, mailer } = setup();
    mailer.send.mockRejectedValue(new Error('serveur e-mail en panne'));

    const result = await service.placeOrder({ email: EMAIL, items: [{ dishId: PIZZA, quantity: 1 }] });

    expect(result).toMatchObject({ id: 7, emailSent: false });
  });
});