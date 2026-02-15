const { serviceModel } = require("../models");

const createService = async (req, res) => {
    try {
        let user = req.user;
        let { name, description, price, duration, category, image } = req.body;
        if (!name || !description || !price || !duration) {
            return res.status(400).json({ error: "Name, description, price and duration are required" });
        }
        if (user.role !== "admin") {
            return res.status(403).json({ error: "Access denied! Admin only." });
        }
        let newService = await serviceModel.create({
            name, description, price, duration,
            image: image || "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=400",
            category: category || "other"
        });
        return res.status(201).json({ message: "Service added successfully!", service: newService });
    } catch (error) {
        console.error("Create service error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const getAllservices = async (req, res) => {
    try {
        let allServices = await serviceModel.findAll({ where: { isActive: true } });
        return res.json(allServices);
    } catch (error) {
        console.error("Get services error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const getService = async (req, res) => {
    try {
        let { id } = req.params;
        let service = await serviceModel.findOne({ where: { id: id } });
        if (!service) {
            return res.status(404).json({ error: "Service does not exist" });
        }
        return res.json(service);
    } catch (error) {
        console.error("Get service error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const updateService = async (req, res) => {
    try {
        let { id } = req.params;
        let { name, description, duration, price, image, category } = req.body;
        let service = await serviceModel.findOne({ where: { id: id } });
        if (!service) {
            return res.status(404).json({ error: "Service not found" });
        }
        if (name) service.name = name;
        if (description) service.description = description;
        if (price) service.price = price;
        if (image) service.image = image;
        if (category) service.category = category;
        if (duration) service.duration = duration;
        await service.save();
        return res.json({ message: "Updated successfully", service });
    } catch (error) {
        console.error("Update service error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

const deleteService = async (req, res) => {
    try {
        let { id } = req.params;
        let service = await serviceModel.findOne({ where: { id: id } });
        if (!service) {
            return res.status(404).json({ error: "Service not found" });
        }
        await service.destroy();
        return res.json({ message: "Deleted successfully" });
    } catch (error) {
        console.error("Delete service error:", error);
        return res.status(500).json({ error: "Internal server error" });
    }
};

module.exports = { createService, getAllservices, updateService, deleteService, getService };