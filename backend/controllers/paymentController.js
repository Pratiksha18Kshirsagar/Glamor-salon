const Razorpay = require("razorpay");
const crypto = require("crypto");
const { appointmentModel, paymentModel, serviceModel } = require("../models");

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
});

const createOrder = async (req, res) => {
    try {
        let { appointmentId } = req.body;
        if (!appointmentId) {
            return res.status(400).json({ error: "appointmentId is required" });
        }

        let appointment = await appointmentModel.findOne({
            where: { id: appointmentId },
            include: [{ model: serviceModel, as: "Service" }]
        });
        if (!appointment) {
            return res.status(404).json({ error: "Appointment not found" });
        }
        if (appointment.userId !== req.user.id) {
            return res.status(403).json({ error: "Not authorized" });
        }

        const amount = Math.round(appointment.Service.price * 100); // Convert to paise

        const options = {
            amount: amount,
            currency: "INR",
            receipt: `receipt_appt_${appointmentId}`,
            notes: {
                appointmentId: appointmentId,
                userId: req.user.id
            }
        };

        const order = await razorpay.orders.create(options);

        // Create payment record
        await paymentModel.create({
            appointmentId,
            userId: req.user.id,
            amount: appointment.Service.price,
            razorpayOrderId: order.id,
            status: "pending"
        });

        return res.json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: process.env.RAZORPAY_KEY_ID
        });
    } catch (error) {
        console.error("Create order error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const verifyPayment = async (req, res) => {
    try {
        let { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({ error: "All payment fields are required" });
        }

        // Verify signature
        const body = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(body.toString())
            .digest("hex");

        if (expectedSignature !== razorpay_signature) {
            return res.status(400).json({ error: "Payment verification failed" });
        }

        // Update payment
        let payment = await paymentModel.findOne({ where: { razorpayOrderId: razorpay_order_id } });
        if (!payment) {
            return res.status(404).json({ error: "Payment record not found" });
        }

        payment.razorpayPaymentId = razorpay_payment_id;
        payment.razorpaySignature = razorpay_signature;
        payment.status = "completed";
        await payment.save();

        // Update appointment payment status
        let appointment = await appointmentModel.findOne({ where: { id: payment.appointmentId } });
        if (appointment) {
            appointment.paymentStatus = "paid";
            appointment.status = "confirmed";
            await appointment.save();
        }

        return res.json({ message: "Payment verified successfully", payment });
    } catch (error) {
        console.error("Verify payment error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const getPaymentStatus = async (req, res) => {
    try {
        let { appointmentId } = req.params;
        let payment = await paymentModel.findOne({ where: { appointmentId } });
        if (!payment) {
            return res.status(404).json({ error: "No payment found for this appointment" });
        }
        return res.json(payment);
    } catch (error) {
        console.error("Get payment status error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

module.exports = { createOrder, verifyPayment, getPaymentStatus };
