const express = require("express");
const router = express.Router();
const { auth, adminOnly } = require("../middlewares/auth");
const { getAllservices, updateService, deleteService, createService, getService } = require("../controllers/serviceController");

router.post("/createService", auth, adminOnly, createService);
router.get("/getAllServices", getAllservices);
router.get("/getService/:id", getService);
router.put("/updateService/:id", auth, adminOnly, updateService);
router.delete("/deleteService/:id", auth, adminOnly, deleteService);

module.exports = router;