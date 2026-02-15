const SibApiV3Sdk = require("sib-api-v3-sdk");

const defaultClient = SibApiV3Sdk.ApiClient.instance;
const apiKey = defaultClient.authentications["api-key"];
apiKey.apiKey = process.env.BREVO_API_KEY;

const apiInstance = new SibApiV3Sdk.TransactionalEmailsApi();

const sendEmail = async (to, subject, htmlContent) => {
    try {
        const sendSmtpEmail = new SibApiV3Sdk.SendSmtpEmail();
        sendSmtpEmail.subject = subject;
        sendSmtpEmail.htmlContent = htmlContent;
        sendSmtpEmail.sender = {
            name: process.env.SENDER_NAME || "Glamour Salon",
            email: process.env.SENDER_EMAIL || "girishpatil621@gmail.com"
        };
        sendSmtpEmail.to = [{ email: to }];

        const data = await apiInstance.sendTransacEmail(sendSmtpEmail);
        console.log("Email sent successfully:", data);
        return data;
    } catch (error) {
        console.error("Email sending error:", error);
        throw error;
    }
};

const sendBookingConfirmation = async (email, details) => {
    const subject = "✨ Booking Confirmed - Glamour Salon";
    const html = `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #1a1033, #0a0a1a); color: #ffffff; border-radius: 16px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #7c3aed, #a855f7); padding: 30px; text-align: center;">
            <h1 style="margin: 0; font-size: 28px; color: #ffd700;">✨ Glamour Salon</h1>
            <p style="margin: 5px 0 0; color: #e9d5ff;">Booking Confirmation</p>
        </div>
        <div style="padding: 30px;">
            <p style="font-size: 18px; color: #e9d5ff;">Hello <strong style="color: #ffd700;">${details.customerName}</strong>,</p>
            <p style="color: #c4b5fd;">Your appointment has been booked successfully!</p>
            <div style="background: rgba(124, 58, 237, 0.2); border: 1px solid rgba(124, 58, 237, 0.4); border-radius: 12px; padding: 20px; margin: 20px 0;">
                <p style="margin: 8px 0; color: #e9d5ff;">📋 <strong>Service:</strong> ${details.serviceName}</p>
                <p style="margin: 8px 0; color: #e9d5ff;">👤 <strong>Stylist:</strong> ${details.staffName}</p>
                <p style="margin: 8px 0; color: #e9d5ff;">📅 <strong>Date:</strong> ${details.date}</p>
                <p style="margin: 8px 0; color: #e9d5ff;">🕐 <strong>Time:</strong> ${details.timeSlot}</p>
            </div>
            <p style="color: #a78bfa; font-size: 14px;">If you need to reschedule or cancel, please visit your bookings page.</p>
        </div>
        <div style="background: rgba(124, 58, 237, 0.15); padding: 15px; text-align: center;">
            <p style="margin: 0; color: #7c3aed; font-size: 12px;">© 2026 Glamour Salon. All rights reserved.</p>
        </div>
    </div>`;
    return sendEmail(email, subject, html);
};

const sendAppointmentReminder = async (email, details) => {
    const subject = "⏰ Appointment Reminder - Glamour Salon";
    const html = `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #1a1033, #0a0a1a); color: #ffffff; border-radius: 16px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #7c3aed, #a855f7); padding: 30px; text-align: center;">
            <h1 style="margin: 0; font-size: 28px; color: #ffd700;">⏰ Reminder</h1>
            <p style="margin: 5px 0 0; color: #e9d5ff;">Glamour Salon</p>
        </div>
        <div style="padding: 30px;">
            <p style="font-size: 18px; color: #e9d5ff;">Hello <strong style="color: #ffd700;">${details.customerName}</strong>,</p>
            <p style="color: #c4b5fd;">This is a reminder for your upcoming appointment tomorrow!</p>
            <div style="background: rgba(124, 58, 237, 0.2); border: 1px solid rgba(124, 58, 237, 0.4); border-radius: 12px; padding: 20px; margin: 20px 0;">
                <p style="margin: 8px 0; color: #e9d5ff;">📋 <strong>Service:</strong> ${details.serviceName}</p>
                <p style="margin: 8px 0; color: #e9d5ff;">📅 <strong>Date:</strong> ${details.date}</p>
                <p style="margin: 8px 0; color: #e9d5ff;">🕐 <strong>Time:</strong> ${details.timeSlot}</p>
            </div>
            <p style="color: #a78bfa; font-size: 14px;">We look forward to seeing you!</p>
        </div>
    </div>`;
    return sendEmail(email, subject, html);
};

const sendCancellationEmail = async (email, details) => {
    const subject = "❌ Appointment Cancelled - Glamour Salon";
    const html = `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background: linear-gradient(135deg, #1a1033, #0a0a1a); color: #ffffff; border-radius: 16px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #dc2626, #ef4444); padding: 30px; text-align: center;">
            <h1 style="margin: 0; font-size: 28px; color: #fff;">❌ Cancelled</h1>
            <p style="margin: 5px 0 0; color: #fecaca;">Glamour Salon</p>
        </div>
        <div style="padding: 30px;">
            <p style="font-size: 18px; color: #e9d5ff;">Hello <strong style="color: #ffd700;">${details.customerName}</strong>,</p>
            <p style="color: #c4b5fd;">Your appointment has been cancelled.</p>
            <div style="background: rgba(220, 38, 38, 0.15); border: 1px solid rgba(220, 38, 38, 0.3); border-radius: 12px; padding: 20px; margin: 20px 0;">
                <p style="margin: 8px 0; color: #e9d5ff;">📋 <strong>Service:</strong> ${details.serviceName}</p>
                <p style="margin: 8px 0; color: #e9d5ff;">📅 <strong>Date:</strong> ${details.date}</p>
                <p style="margin: 8px 0; color: #e9d5ff;">🕐 <strong>Time:</strong> ${details.timeSlot}</p>
            </div>
            <p style="color: #a78bfa; font-size: 14px;">You can book a new appointment anytime from our website.</p>
        </div>
    </div>`;
    return sendEmail(email, subject, html);
};

module.exports = { sendBookingConfirmation, sendAppointmentReminder, sendCancellationEmail };
