const { DataTypes } = require("sequelize");
const sequelize = require("../utils/db");


const StaffService = sequelize.define("StaffService", {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    staffId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    serviceId: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
})


module.exports = StaffService;