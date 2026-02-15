const express = require("express");
const app = express();
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const port = process.env.PORT || 4000;
const sequelize = require("./utils/db");

// Import models to set up associations
require("./models");

// Import routes
const userRoutes = require("./routes/userRoutes");
const serviceRoutes = require("./routes/serviceRoutes");
const staffRoutes = require("./routes/staffRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const adminRoutes = require("./routes/adminRoutes");

// Import cron jobs
const { initCronJobs } = require("./utils/cronJobs");

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({ origin: "*" }));

// Serve frontend static files
app.use(express.static(path.join(__dirname, "../frontend")));

// API Routes
app.use("/user", userRoutes);
app.use("/service", serviceRoutes);
app.use("/staff", staffRoutes);
app.use("/appointment", appointmentRoutes);
app.use("/review", reviewRoutes);
app.use("/payment", paymentRoutes);
app.use("/admin", adminRoutes);

// Serve frontend pages
app.get("/", (req, res) => {
    res.redirect("/views/services.html");
});

// Sync database and start server
sequelize.sync({ alter: true }).then(() => {
    console.log("Database synced successfully");
    app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
        initCronJobs();
    });
}).catch(err => {
    console.error("Database sync failed:", err);
});