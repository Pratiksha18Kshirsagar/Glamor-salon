const express = require("express");
const router = express.Router();
const { auth } = require("../middlewares/auth");
const { createOrder, verifyPayment, getPaymentStatus } = require("../controllers/paymentController");

router.post("/create-order", auth, createOrder);
router.post("/verify", auth, verifyPayment);
router.get("/status/:appointmentId", auth, getPaymentStatus);

module.exports = router;
