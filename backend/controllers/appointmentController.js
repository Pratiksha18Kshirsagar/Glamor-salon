const { Op } = require("sequelize");
const { serviceModel, userModel, appointmentModel } = require("../models");
const { sendBookingConfirmation, sendCancellationEmail } = require("../utils/emailService");

const createAppointment = async (req, res) => {
    try {
        let { serviceId, staffId, date, timeSlot, notes } = req.body;
        if (!serviceId || !date || !timeSlot) {
            return res.status(400).json({ error: "serviceId, date, and timeSlot are required" });
        }

        // Check for conflicting appointments if staff specified
        if (staffId) {
            let conflict = await appointmentModel.findOne({
                where: {
                    staffId: staffId,
                    date: date,
                    timeSlot: timeSlot,
                    status: { [Op.in]: ["pending", "confirmed"] }
                }
            });
            if (conflict) {
                return res.status(409).json({ error: "This time slot is already booked for the selected staff!" });
            }
        }

        let newAppointment = await appointmentModel.create({
            userId: req.user.id,
            staffId: staffId || null,
            date,
            timeSlot,
            serviceId,
            notes: notes || null
        });

        // Fetch with details for email
        let appointment = await appointmentModel.findOne({
            where: { id: newAppointment.id },
            include: [
                { model: serviceModel, as: "Service" },
                { model: userModel, as: "staff", attributes: ['id', 'name'] }
            ]
        });

        // Send confirmation email
        try {
            await sendBookingConfirmation(req.user.email, {
                customerName: req.user.name,
                serviceName: appointment.Service?.name,
                staffName: appointment.staff?.name || "Any available",
                date: appointment.date,
                timeSlot: appointment.timeSlot
            });
        } catch (emailErr) {
            console.error("Email sending failed:", emailErr);
        }

        return res.status(201).json({ message: "Appointment booked successfully!", appointment });
    } catch (error) {
        console.error("Create appointment error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const getMyAppointments = async (req, res) => {
    try {
        let myAppointments = await appointmentModel.findAll({
            where: { userId: req.user.id },
            include: [
                { model: serviceModel, as: "Service" },
                { model: userModel, as: "staff", attributes: ['id', 'name'] }
            ],
            order: [['date', 'DESC'], ['timeSlot', 'DESC']]
        });
        return res.json(myAppointments);
    } catch (error) {
        console.error("Get my appointments error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const getAllAppointments = async (req, res) => {
    try {
        let allAppointments = await appointmentModel.findAll({
            include: [
                { model: userModel, as: "customer", attributes: ['id', 'name', 'email'] },
                { model: serviceModel, as: "Service" },
                { model: userModel, as: "staff", attributes: ['id', 'name'] }
            ],
            order: [["date", "DESC"], ["timeSlot", "DESC"]]
        });
        return res.json(allAppointments);
    } catch (error) {
        console.error("Get all appointments error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const updateAppointment = async (req, res) => {
    try {
        let { id } = req.params;
        let { status } = req.body;
        let appointment = await appointmentModel.findOne({ where: { id: id } });
        if (!appointment) {
            return res.status(404).json({ error: "Appointment not found!" });
        }
        appointment.status = status;
        await appointment.save();
        return res.json({ message: "Appointment updated", appointment });
    } catch (error) {
        console.error("Update appointment error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const rescheduleAppointment = async (req, res) => {
    try {
        let { id } = req.params;
        let { date, timeSlot } = req.body;
        if (!date || !timeSlot) {
            return res.status(400).json({ error: "date and timeSlot are required" });
        }

        let appointment = await appointmentModel.findOne({ where: { id: id } });
        if (!appointment) {
            return res.status(404).json({ error: "Appointment not found!" });
        }
        if (appointment.userId !== req.user.id && req.user.role !== "admin") {
            return res.status(403).json({ error: "Not authorized!" });
        }
        if (appointment.status === "completed" || appointment.status === "cancelled") {
            return res.status(400).json({ error: "Cannot reschedule a " + appointment.status + " appointment" });
        }

        // Check conflict if staff is assigned
        if (appointment.staffId) {
            let conflict = await appointmentModel.findOne({
                where: {
                    staffId: appointment.staffId,
                    date: date,
                    timeSlot: timeSlot,
                    status: { [Op.in]: ["pending", "confirmed"] },
                    id: { [Op.ne]: id }
                }
            });
            if (conflict) {
                return res.status(409).json({ error: "This time slot is already booked!" });
            }
        }

        appointment.date = date;
        appointment.timeSlot = timeSlot;
        await appointment.save();
        return res.json({ message: "Appointment rescheduled successfully!", appointment });
    } catch (error) {
        console.error("Reschedule appointment error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const cancelAppointment = async (req, res) => {
    try {
        let { id } = req.params;
        let appointment = await appointmentModel.findOne({
            where: { id: id },
            include: [
                { model: serviceModel, as: "Service" },
                { model: userModel, as: "staff", attributes: ['id', 'name'] }
            ]
        });
        if (!appointment) {
            return res.status(404).json({ error: "Appointment not found!" });
        }
        if (appointment.userId !== req.user.id && req.user.role !== "admin") {
            return res.status(403).json({ error: "Not authorized!" });
        }
        if (appointment.status === "completed") {
            return res.status(400).json({ error: "Cannot cancel a completed appointment!" });
        }

        appointment.status = "cancelled";
        await appointment.save();

        // Send cancellation email
        try {
            await sendCancellationEmail(req.user.email, {
                customerName: req.user.name,
                serviceName: appointment.Service?.name,
                date: appointment.date,
                timeSlot: appointment.timeSlot
            });
        } catch (emailErr) {
            console.error("Cancellation email failed:", emailErr);
        }

        return res.json({ message: "Appointment cancelled successfully!", appointment });
    } catch (error) {
        console.error("Cancel appointment error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const getAvailableSlots = async (req, res) => {
    try {
        let { date, staffId, serviceId } = req.query;
        if (!date) {
            return res.status(400).json({ error: "date is required" });
        }

        const allSlots = [
            "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
            "12:00", "12:30", "13:00", "13:30", "14:00", "14:30",
            "15:00", "15:30", "16:00", "16:30", "17:00", "17:30",
            "18:00", "18:30", "19:00", "19:30", "20:00"
        ];

        let whereClause = {
            date: date,
            status: { [Op.in]: ["pending", "confirmed"] }
        };

        if (staffId) {
            whereClause.staffId = staffId;
        }

        let bookedAppointments = await appointmentModel.findAll({
            where: whereClause,
            attributes: ['timeSlot']
        });

        let bookedSlots = bookedAppointments.map(a => a.timeSlot);
        let availableSlots = allSlots.filter(slot => !bookedSlots.includes(slot));

        return res.json(availableSlots);
    } catch (error) {
        console.error("Get available slots error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

module.exports = { createAppointment, getMyAppointments, getAllAppointments, updateAppointment, rescheduleAppointment, cancelAppointment, getAvailableSlots };