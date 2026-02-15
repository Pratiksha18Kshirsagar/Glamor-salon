const bcrypt = require("bcrypt");
const { userModel, serviceModel, StaffService } = require("../models");

const createStaff = async (req, res) => {
    try {
        let { name, email, password, phoneNumber } = req.body;
        if (!name || !email || !password || !phoneNumber) {
            return res.status(400).json({ error: "All fields are required" });
        }

        let existing = await userModel.findOne({ where: { email } });
        if (existing) {
            return res.status(409).json({ error: "Email already in use" });
        }

        let hashedPassword = await bcrypt.hash(password, 10);
        let newStaff = await userModel.create({
            name, email, password: hashedPassword, role: "staff", phoneNumber
        });
        return res.status(201).json({
            message: "Successfully created staff!",
            staff: { id: newStaff.id, name: newStaff.name, email: newStaff.email, phoneNumber: newStaff.phoneNumber, role: newStaff.role }
        });
    } catch (error) {
        console.error("Create staff error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const getAllStaff = async (req, res) => {
    try {
        let allStaff = await userModel.findAll({
            where: { role: "staff" },
            attributes: ['id', 'name', 'email', 'phoneNumber'],
            include: [{ model: serviceModel, as: "Services", attributes: ['id', 'name'], through: { attributes: [] } }]
        });
        return res.json(allStaff);
    } catch (error) {
        console.error("Get all staff error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const deleteStaff = async (req, res) => {
    try {
        let { id } = req.params;
        await StaffService.destroy({ where: { staffId: id } });
        await userModel.destroy({ where: { id: id } });
        return res.json({ message: "Deleted successfully" });
    } catch (error) {
        console.error("Delete staff error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const assignServices = async (req, res) => {
    try {
        let { staffId, serviceIds } = req.body;
        if (!staffId || !serviceIds || !Array.isArray(serviceIds)) {
            return res.status(400).json({ error: "staffId and serviceIds array are required" });
        }

        let staff = await userModel.findOne({ where: { id: staffId } });
        if (!staff) {
            return res.status(404).json({ error: "No staff exists!" });
        }
        if (staff.role !== "staff") {
            return res.status(400).json({ error: "Not a staff member!" });
        }

        // Add each service (skip duplicates)
        for (let serviceId of serviceIds) {
            let exists = await StaffService.findOne({ where: { staffId, serviceId } });
            if (!exists) {
                await StaffService.create({ staffId, serviceId });
            }
        }

        // Fetch updated staff with services
        let updatedStaff = await userModel.findOne({
            where: { id: staffId },
            attributes: ['id', 'name', 'email', 'phoneNumber'],
            include: [{ model: serviceModel, as: "Services", attributes: ['id', 'name'], through: { attributes: [] } }]
        });

        return res.json({ message: "Services assigned successfully", staff: updatedStaff });
    } catch (error) {
        console.error("Assign services error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const removeService = async (req, res) => {
    try {
        let { staffId, serviceId } = req.body;
        if (!staffId || !serviceId) {
            return res.status(400).json({ error: "staffId and serviceId are required" });
        }
        await StaffService.destroy({ where: { staffId, serviceId } });
        return res.json({ message: "Service removed from staff successfully" });
    } catch (error) {
        console.error("Remove service error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const getStaffServices = async (req, res) => {
    try {
        let { staffId } = req.params;
        let staff = await userModel.findOne({
            where: { id: staffId },
            attributes: ['id', 'name'],
            include: [{ model: serviceModel, as: "Services", attributes: ['id', 'name', 'duration', 'price'], through: { attributes: [] } }]
        });
        if (!staff) {
            return res.status(404).json({ error: "Staff not found" });
        }
        return res.json(staff);
    } catch (error) {
        console.error("Get staff services error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const getStaffForService = async (req, res) => {
    try {
        let { serviceId } = req.params;
        let service = await serviceModel.findOne({
            where: { id: serviceId },
            include: [{ model: userModel, as: "Staff", attributes: ['id', 'name'], through: { attributes: [] } }]
        });
        if (!service) {
            return res.status(404).json({ error: "Service not found" });
        }
        return res.json(service.Staff);
    } catch (error) {
        console.error("Get staff for service error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

module.exports = { getAllStaff, createStaff, deleteStaff, assignServices, removeService, getStaffServices, getStaffForService };