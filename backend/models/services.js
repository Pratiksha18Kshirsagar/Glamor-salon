const sequelize = require("../utils/db");
const{DataTypes} = require("sequelize");

const Service = sequelize.define("Service" , {
    id:{
        type:DataTypes.INTEGER,
        autoIncrement:true,
        allowNull:false,
        primaryKey:true
    },
    name:{
        type:DataTypes.STRING,
        allowNull:false
    },
    description:{
        type:DataTypes.STRING,
        allowNull:false
    },
    duration:{
        type:DataTypes.INTEGER,
        allowNull:false
    },
    price:{
        type:DataTypes.DECIMAL(10,2),
        allowNull:false
    },
    image:{
        type:DataTypes.STRING,
        allowNull:false
    },
    category:{
        type:DataTypes.STRING,
        defaultValue:"other"
    },
    isActive:{
        type:DataTypes.BOOLEAN,
        defaultValue:true
    }
});


module.exports = Service;