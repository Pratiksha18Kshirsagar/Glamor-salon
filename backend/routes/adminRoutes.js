const express = require("express");
const router = express.Router();
const { auth, adminOnly } = require("../middlewares/auth");
const { getAllUsers } = require("../controllers/userController");
const { getAllAppointments } = require("../controllers/appointmentController");
const { getAllReviews } = require("../controllers/reviewController");

router.get("/users", auth, adminOnly, getAllUsers);
router.get("/appointments", auth, adminOnly, getAllAppointments);
router.get("/reviews", auth, adminOnly, getAllReviews);

module.exports = router;
