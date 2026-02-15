const express = require("express");
const router = express.Router();
const { auth, staffOrAdmin } = require("../middlewares/auth");
const { createReview, getServiceReviews, respondToReview, getMyReviews, getAllReviews } = require("../controllers/reviewController");

router.post("/create", auth, createReview);
router.get("/service/:serviceId", getServiceReviews);
router.put("/respond/:id", auth, staffOrAdmin, respondToReview);
router.get("/my", auth, getMyReviews);
router.get("/all", getAllReviews);

module.exports = router;
