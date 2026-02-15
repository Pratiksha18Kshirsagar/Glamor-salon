const userModel = require("./user");
const serviceModel = require("./services");
const StaffService = require("./serviceStaff");
const appointmentModel = require("./appointment");
const reviewModel = require("./review");
const paymentModel = require("./payment");

// Staff <-> Service (many-to-many)
userModel.belongsToMany(serviceModel, { through: StaffService, foreignKey: "staffId", as: "Services" });
serviceModel.belongsToMany(userModel, { through: StaffService, foreignKey: "serviceId", as: "Staff" });

// User -> Appointments (as customer)
userModel.hasMany(appointmentModel, { foreignKey: "userId", as: "customerAppointments" });
appointmentModel.belongsTo(userModel, { foreignKey: "userId", as: "customer" });

// Service -> Appointments
serviceModel.hasMany(appointmentModel, { foreignKey: "serviceId" });
appointmentModel.belongsTo(serviceModel, { foreignKey: "serviceId", as: "Service" });

// Staff -> Appointments
userModel.hasMany(appointmentModel, { foreignKey: "staffId", as: "staffAppointments" });
appointmentModel.belongsTo(userModel, { foreignKey: "staffId", as: "staff" });

// User -> Reviews
userModel.hasMany(reviewModel, { foreignKey: "userId" });
reviewModel.belongsTo(userModel, { foreignKey: "userId", as: "customer" });

// Service -> Reviews
serviceModel.hasMany(reviewModel, { foreignKey: "serviceId" });
reviewModel.belongsTo(serviceModel, { foreignKey: "serviceId" });

// Appointment -> Review (one-to-one)
appointmentModel.hasOne(reviewModel, { foreignKey: "appointmentId" });
reviewModel.belongsTo(appointmentModel, { foreignKey: "appointmentId" });

// Appointment -> Payment
appointmentModel.hasOne(paymentModel, { foreignKey: "appointmentId" });
paymentModel.belongsTo(appointmentModel, { foreignKey: "appointmentId" });

// User -> Payments
userModel.hasMany(paymentModel, { foreignKey: "userId" });
paymentModel.belongsTo(userModel, { foreignKey: "userId" });

module.exports = { userModel, serviceModel, StaffService, appointmentModel, reviewModel, paymentModel };