const cron = require("node-cron");
const { Op } = require("sequelize");
const { appointmentModel, userModel, serviceModel } = require("../models");
const { sendAppointmentReminder } = require("./emailService");

const initCronJobs = () => {
    // Run every day at 9 AM to send reminders for tomorrow's appointments
    cron.schedule("0 9 * * *", async () => {
        console.log("Running appointment reminder cron job...");
        try {
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            const tomorrowStr = tomorrow.toISOString().split("T")[0];

            const appointments = await appointmentModel.findAll({
                where: {
                    date: tomorrowStr,
                    status: { [Op.in]: ["pending", "confirmed"] },
                    reminder_sent: false
                },
                include: [
                    { model: userModel, as: "customer", attributes: ['id', 'name', 'email'] },
                    { model: serviceModel, as: "Service", attributes: ['name'] }
                ]
            });

            console.log(`Found ${appointments.length} appointments for tomorrow needing reminders`);

            for (let appointment of appointments) {
                try {
                    await sendAppointmentReminder(appointment.customer.email, {
                        customerName: appointment.customer.name,
                        serviceName: appointment.Service?.name || "Salon Service",
                        date: appointment.date,
                        timeSlot: appointment.timeSlot
                    });

                    appointment.reminder_sent = true;
                    await appointment.save();
                    console.log(`Reminder sent to ${appointment.customer.email}`);
                } catch (emailErr) {
                    console.error(`Failed to send reminder to ${appointment.customer.email}:`, emailErr);
                }
            }
        } catch (error) {
            console.error("Cron job error:", error);
        }
    });

    console.log("Cron jobs initialized - appointment reminders scheduled for 9 AM daily");
};

module.exports = { initCronJobs };
