const express = require("express");
const router = express.Router();
const { auth, adminOnly } = require("../middlewares/auth");
const { createAppointment, getMyAppointments, getAllAppointments, updateAppointment, rescheduleAppointment, cancelAppointment, getAvailableSlots } = require("../controllers/appointmentController");

router.post("/create", auth, createAppointment);
router.get("/my", auth, getMyAppointments);
router.get("/all", auth, adminOnly, getAllAppointments);
router.put("/update/:id", auth, adminOnly, updateAppointment);
router.put("/reschedule/:id", auth, rescheduleAppointment);
router.put("/cancel/:id", auth, cancelAppointment);
router.get("/available-slots", auth, getAvailableSlots);

module.exports = router;
