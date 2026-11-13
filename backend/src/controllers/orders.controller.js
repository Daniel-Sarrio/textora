// Historial de pedidos del usuario autenticado.
// El id del usuario sale siempre de la sesión (req.userId), nunca de la URL,
// así cada usuario solo puede consultar sus propios pedidos.
async function getMyOrders(req, res, next) {
  try {
    const database = req.app.locals.database;

    // 1. Pedidos del usuario, del más reciente al más antiguo.
    const ordersResult = await database.query(
      `SELECT id, total, status, created_at
       FROM orders
       WHERE user_id = $1
       ORDER BY created_at DESC, id DESC`,
      [req.userId],
    );

    if (ordersResult.rows.length === 0) {
      return res.json({ orders: [] });
    }

    // 2. Líneas de esos pedidos. Se vuelve a filtrar por user_id como
    // medida extra de seguridad.
    const itemsResult = await database.query(
      `SELECT oi.order_id, oi.product_name, oi.size, oi.color,
              oi.quantity, oi.unit_price
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.user_id = $1
       ORDER BY oi.id`,
      [req.userId],
    );

    // 3. Se agrupan las líneas dentro de su pedido.
    const orders = ordersResult.rows.map((order) => ({
      id: order.id,
      total: Number(order.total),
      status: order.status,
      createdAt: order.created_at,
      items: itemsResult.rows
        .filter((item) => String(item.order_id) === String(order.id))
        .map((item) => ({
          productName: item.product_name,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
          unitPrice: Number(item.unit_price),
        })),
    }));

    res.json({ orders });
  } catch (error) {
    next(error);
  }
}

module.exports = { getMyOrders };
