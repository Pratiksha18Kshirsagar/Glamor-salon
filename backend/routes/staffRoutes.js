const express = require("express");
const router = express.Router();
const { auth, adminOnly } = require("../middlewares/auth");
const { getAllStaff, createStaff, deleteStaff, assignServices, removeService, getStaffServices, getStaffForService } = require("../controllers/staffController");

router.get("/all", getAllStaff);
router.post("/create", auth, adminOnly, createStaff);
router.delete("/delete/:id", auth, adminOnly, deleteStaff);
router.post("/assign-service", auth, adminOnly, assignServices);
router.post("/remove-service", auth, adminOnly, removeService);
router.get("/services/:staffId", getStaffServices);
router.get("/for-service/:serviceId", getStaffForService);

module.exports = router;
