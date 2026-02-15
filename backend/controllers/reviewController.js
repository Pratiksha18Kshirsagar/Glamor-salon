const { reviewModel, userModel, serviceModel, appointmentModel } = require("../models");

const createReview = async (req, res) => {
    try {
        let { appointmentId, rating, comment } = req.body;
        if (!appointmentId || !rating) {
            return res.status(400).json({ error: "appointmentId and rating are required" });
        }

        let appointment = await appointmentModel.findOne({ where: { id: appointmentId } });
        if (!appointment) {
            return res.status(404).json({ error: "Appointment not found" });
        }
        if (appointment.userId !== req.user.id) {
            return res.status(403).json({ error: "You can only review your own appointments" });
        }
        if (appointment.status !== "completed") {
            return res.status(400).json({ error: "You can only review completed appointments" });
        }

        // Check if already reviewed
        let existingReview = await reviewModel.findOne({ where: { appointmentId } });
        if (existingReview) {
            return res.status(409).json({ error: "You have already reviewed this appointment" });
        }

        let review = await reviewModel.create({
            userId: req.user.id,
            serviceId: appointment.serviceId,
            appointmentId,
            rating,
            comment: comment || null
        });

        return res.status(201).json({ message: "Review created successfully", review });
    } catch (error) {
        console.error("Create review error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const getServiceReviews = async (req, res) => {
    try {
        let { serviceId } = req.params;
        let reviews = await reviewModel.findAll({
            where: { serviceId },
            include: [
                { model: userModel, as: "customer", attributes: ['id', 'name'] }
            ],
            order: [['createdAt', 'DESC']]
        });
        return res.json(reviews);
    } catch (error) {
        console.error("Get service reviews error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const respondToReview = async (req, res) => {
    try {
        let { id } = req.params;
        let { staffResponse } = req.body;
        if (!staffResponse) {
            return res.status(400).json({ error: "staffResponse is required" });
        }

        let review = await reviewModel.findOne({ where: { id } });
        if (!review) {
            return res.status(404).json({ error: "Review not found" });
        }

        review.staffResponse = staffResponse;
        await review.save();
        return res.json({ message: "Response added successfully", review });
    } catch (error) {
        console.error("Respond to review error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const getMyReviews = async (req, res) => {
    try {
        let reviews = await reviewModel.findAll({
            where: { userId: req.user.id },
            include: [
                { model: serviceModel, attributes: ['id', 'name'] },
                { model: appointmentModel, attributes: ['id', 'date', 'timeSlot'] }
            ],
            order: [['createdAt', 'DESC']]
        });
        return res.json(reviews);
    } catch (error) {
        console.error("Get my reviews error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const getAllReviews = async (req, res) => {
    try {
        let reviews = await reviewModel.findAll({
            include: [
                { model: userModel, as: "customer", attributes: ['id', 'name'] },
                { model: serviceModel, attributes: ['id', 'name'] }
            ],
            order: [['createdAt', 'DESC']]
        });
        return res.json(reviews);
    } catch (error) {
        console.error("Get all reviews error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

module.exports = { createReview, getServiceReviews, respondToReview, getMyReviews, getAllReviews };
