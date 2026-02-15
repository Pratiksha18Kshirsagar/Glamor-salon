const express = require("express");
const router = express.Router();
const { auth } = require("../middlewares/auth");
const { signup, login, editProfile, getProfile } = require("../controllers/userController");

router.post("/signup", signup);
router.post("/login", login);
router.put("/editProfile", auth, editProfile);
router.get("/profile", auth, getProfile);

module.exports = router;