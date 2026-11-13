const express = require("express");
const controller = require("../controllers/orders.controller");
const { requireAuth } = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/pedidos", requireAuth, controller.getMyOrders);

module.exports = router;
