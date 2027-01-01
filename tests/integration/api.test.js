const request = require('supertest');
const { Pool } = require('pg');
const { PostgreSqlContainer } = require('@testcontainers/postgresql');
const { createApp } = require('../../src/app');
const { initDb } = require('../../src/db/init');

const EMAIL = 'sara@test.tn';
let container;
let pool;
let app;

// Une seule fois : démarre un PostgreSQL jetable dans Docker
beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:16-alpine').start();
  pool = new Pool({ connectionString: container.getConnectionUri() });
  app = createApp({ pool });
}, 120000);

// Avant chaque test : base remise à neuf
beforeEach(async () => {
  await initDb(pool);
});

afterAll(async () => {
  await pool?.end();
  await container?.stop();
});

const topUp = (amount) => request(app).post(`/cards/${EMAIL}/topups`).send({ amount });
const order = (items, promoCode) => request(app).post('/orders').send({ email: EMAIL, items, promoCode });

describe('API et base PostgreSQL', () => {
  test('GET /menu renvoie les 4 plats de départ', async () => {
    const response = await request(app).get('/menu');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(4);
    expect(response.body[1]).toEqual({ id: 2, name: 'Pizza', type: 'plat', price: 6.5, stock: 10 });
  });

  test('RG-02 : la première recharge crée la carte en base', async () => {
    await topUp(10).expect(200, { email: EMAIL, balance: 10 });

    await request(app).get(`/cards/${EMAIL}`).expect(200, { email: EMAIL, balance: 10 });
  });

  test('RG-01 : une carte inconnue renvoie 404', async () => {
    const response = await request(app).get('/cards/inconnu@test.tn');

    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error');
  });

  test('RG-07 : une commande débite la carte et baisse le stock', async () => {
    await topUp(20);

    const response = await order([{ dishId: 2, quantity: 2 }]);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ total: 13, status: 'preparing' });
    const card = await request(app).get(`/cards/${EMAIL}`);
    expect(card.body.balance).toBe(7);
    const menu = await request(app).get('/menu');
    expect(menu.body.find((dish) => dish.id === 2).stock).toBe(8);
  });

  test('RG-10 : une annulation rend l\'argent et le stock', async () => {
    await topUp(20);
    const { body: created } = await order([{ dishId: 2, quantity: 2 }]);

    const response = await request(app).delete(`/orders/${created.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id: created.id, status: 'cancelled', refund: 13 });
    const card = await request(app).get(`/cards/${EMAIL}`);
    expect(card.body.balance).toBe(20);
    const menu = await request(app).get('/menu');
    expect(menu.body.find((dish) => dish.id === 2).stock).toBe(10);
  });

  test('RG-06 : le code promo reste utilisé après une annulation', async () => {
    await topUp(20);
    const { body: created } = await order([{ dishId: 1, quantity: 1 }], 'ETU10');
    await request(app).delete(`/orders/${created.id}`);

    const response = await order([{ dishId: 1, quantity: 1 }], 'ETU10');

    expect(response.status).toBe(400);
  });

  test('RG-11 : l\'historique va de la plus récente à la plus ancienne', async () => {
    await topUp(20);
    const first = await order([{ dishId: 1, quantity: 1 }]);
    const second = await order([{ dishId: 3, quantity: 1 }]);

    const response = await request(app).get(`/cards/${EMAIL}/orders`);

    expect(response.status).toBe(200);
    expect(response.body.map((item) => item.id)).toEqual([second.body.id, first.body.id]);
  });
});