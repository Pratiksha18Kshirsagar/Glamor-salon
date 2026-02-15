const Sequelize = require("sequelize");
const sequelize = new Sequelize("glamor_db", "root", "Pratiksha@18", {
    host: "localhost",
    dialect: "mysql"
});



(async () => {
    try {
        await sequelize.authenticate();
        console.log("Successfully connected withe the database!");
    } catch (error) {
        console.log("Failed to connect with the database");
    }
})();


module.exports = sequelize;



