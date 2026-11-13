const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { createApp } = require("../server");
const { COOKIE_NAME } = require("../src/middleware/auth.middleware");
const { createSession } = require("../src/services/session.service");

let server;
let baseUrl;

// Datos falsos: el usuario 1 tiene un pedido y el usuario 2 otro.
const orders = [
  { id: 10, user_id: 1, total: "25.50", status: "completed", created_at: "2026-01-10T10:00:00Z" },
  { id: 11, user_id: 2, total: "99.00", status: "pending", created_at: "2026-01-11T10:00:00Z" },
];
const items = [
  { order_id: 10, product_name: "Tejido A", size: "M", color: "Azul", quantity: 2, unit_price: "12.75" },
  { order_id: 11, product_name: "Tejido B", size: "L", color: "Rojo", quantity: 1, unit_price: "99.00" },
];

// Pool falso: imita las dos consultas de orders.controller filtrando por user_id.
const fakeDatabase = {
  async query(sql, params) {
    const userOrders = orders.filter((order) => order.user_id === params[0]);

    if (sql.includes("FROM order_items")) {
      const ids = userOrders.map((order) => order.id);
      return { rows: items.filter((item) => ids.includes(item.order_id)) };
    }

    return { rows: userOrders };
  },
};

const getOrders = (userId) =>
  fetch(`${baseUrl}/api/pedidos`, {
    headers: userId ? { Cookie: `${COOKIE_NAME}=${createSession(userId)}` } : {},
  });

before(async () => {
  const app = createApp({ CORS_ORIGIN: "http://localhost:5500", RATE_LIMIT_MAX: "100" });
  app.locals.database = fakeDatabase;
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

test("exige sesión para ver los pedidos", async () => {
  assert.equal((await getOrders(null)).status, 401);
});

test("cada usuario solo recibe sus propios pedidos", async () => {
  const response = await getOrders(1);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.orders.length, 1);
  assert.equal(body.orders[0].id, 10);
  assert.equal(body.orders[0].total, 25.5);
  assert.deepEqual(body.orders[0].items, [
    { productName: "Tejido A", size: "M", color: "Azul", quantity: 2, unitPrice: 12.75 },
  ]);
});

test("devuelve una lista vacía si el usuario no tiene pedidos", async () => {
  const body = await (await getOrders(3)).json();

  assert.deepEqual(body, { orders: [] });
});
