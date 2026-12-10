import express from "express";
import mongoose from "mongoose";
import Admin from "../model/Admin.js";

const router = express.Router();

//validate mongo db id
function validateAdminId(req, res, next) {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid admin ID" });
    }

    next();
}

function sendError(res, error) {
    if (error?.code === 11000) {
        return res.status(409).json({ message: "Admin already exists" });
    }

    if (error?.name === "ValidationError") {
        return res.status(400).json({
            message: "Validation failed",
            errors: error.errors
        });
    }

    return res.status(500).json({ message: "Internal server error" });
}

// Create an admin
router.post("/", async (req, res) => {
    try {
        const admin = await Admin.create(req.body);
        return res.status(201).json(admin);
    } catch (error) {
        return sendError(res, error);
    }
});

// Get all admins
router.get("/", async (req, res) => {
    try {
        const admins = await Admin.find();
        return res.status(200).json(admins);
    } catch (error) {
        return sendError(res, error);
    }
});

// Get one admin
router.get("/:id", validateAdminId, async (req, res) => {
    try {
        const admin = await Admin.findById(req.params.id);
        if (!admin) {
            return res.status(404).json({ message: "Admin not found" });
        }

        return res.status(200).json(admin);
    } catch (error) {
        return sendError(res, error);
    }
});

// Replace or update an admin
router.put("/:id", validateAdminId, async (req, res) => {
    try {
        const admin = await Admin.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!admin) {
            return res.status(404).json({ message: "Admin not found" });
        }

        return res.status(200).json(admin);
    } catch (error) {
        return sendError(res, error);
    }
});

router.patch("/:id", validateAdminId, async (req, res) => {
    try {
        const admin = await Admin.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { new: true, runValidators: true }
        );

        if (!admin) {
            return res.status(404).json({ message: "Admin not found" });
        }

        return res.status(200).json(admin);
    } catch (error) {
        return sendError(res, error);
    }
});

// Delete an admin
router.delete("/:id", validateAdminId, async (req, res) => {
    try {
        const admin = await Admin.findByIdAndDelete(req.params.id);
        if (!admin) {
            return res.status(404).json({ message: "Admin not found" });
        }

        return res.status(200).json({ message: "Admin deleted successfully" });
    } catch (error) {
        return sendError(res, error);
    }
});

export default router;