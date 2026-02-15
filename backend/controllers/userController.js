const { userModel } = require("../models");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const signup = async (req, res) => {
    try {
        let { name, email, password, phoneNumber } = req.body;
        if (!name || !email || !password || !phoneNumber) {
            return res.status(400).json({ error: "All fields are required!" });
        }

        let userExists = await userModel.findOne({ where: { email } });
        if (userExists) {
            return res.status(409).json({ error: "User already exists!" });
        }

        let hashedPassword = await bcrypt.hash(password, 10);
        let newUser = await userModel.create({
            name, email, password: hashedPassword, phoneNumber
        });

        return res.status(201).json({ message: "User created successfully" });
    } catch (error) {
        console.error("Signup error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const login = async (req, res) => {
    try {
        let { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: "All fields are required!" });
        }
        let user = await userModel.findOne({ where: { email } });
        if (!user) {
            return res.status(404).json({ error: "User does not exist!" });
        }
        let passwordCompared = await bcrypt.compare(password, user.password);
        if (!passwordCompared) {
            return res.status(401).json({ error: "Incorrect password!" });
        }

        let token = jwt.sign(
            { userId: user.id, role: user.role },
            process.env.JWT_SECRET || "secret_key",
            { expiresIn: "24h" }
        );
        return res.json({
            message: "Logged in successfully!",
            token,
            user: { id: user.id, name: user.name, email: user.email, role: user.role, phoneNumber: user.phoneNumber }
        });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const editProfile = async (req, res) => {
    try {
        let { name, email, phoneNumber } = req.body;
        let user = await userModel.findOne({ where: { id: req.user.id } });
        if (name) user.name = name;
        if (email) user.email = email;
        if (phoneNumber) user.phoneNumber = phoneNumber;
        await user.save();
        return res.json({ message: "Edited successfully", user: { id: user.id, name: user.name, email: user.email, role: user.role, phoneNumber: user.phoneNumber } });
    } catch (error) {
        console.error("Edit profile error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const getProfile = async (req, res) => {
    try {
        const user = await userModel.findOne({
            where: { id: req.user.id },
            attributes: ['id', 'name', 'email', 'role', 'phoneNumber']
        });
        return res.json(user);
    } catch (error) {
        console.error("Get profile error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const getAllUsers = async (req, res) => {
    try {
        const users = await userModel.findAll({
            attributes: ['id', 'name', 'email', 'role', 'phoneNumber', 'createdAt']
        });
        return res.json(users);
    } catch (error) {
        console.error("Get all users error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

module.exports = { signup, login, editProfile, getProfile, getAllUsers };
