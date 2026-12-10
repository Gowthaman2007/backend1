import express from "express";
import mongoose from "mongoose";
import { Readable } from "node:stream";
import User from "../model/Users.js";
import cloudinary, { cloudinaryConfigured } from "../config/cloudinary.js";
import uploadSingleFile from "../middleware/uploadMiddleware.js";
import authMiddleware from "../middleware/authMiddleware.js";
import authorizeRoles from "./authorizeRoles.js";

const router = express.Router();
const userFields = ["name", "email", "role"];

router.use(authMiddleware, authorizeRoles("admin"));

function getUserInput(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return null;
    }

    return Object.fromEntries(
        userFields
            .filter((field) => Object.hasOwn(body, field))
            .map((field) => [field, body[field]])
    );
}

function validateUserId(req, res, next) {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid user ID" });
    }

    next();
}

async function loadUser(req, res, next) {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        req.user = user;
        next();
    } catch (error) {
        return sendError(res, error);
    }
}

function sendError(res, error) {
    if (error?.code === 11000) {
        return res.status(409).json({ message: "Email is already registered" });
    }

    if (error?.name === "ValidationError") {
        return res.status(400).json({
            message: "Validation failed",
            errors: error.errors
        });
    }

    if (error?.name === "CastError") {
        return res.status(400).json({ message: "Invalid data" });
    }

    return res.status(500).json({ message: "Internal server error" });
}

router.get("/:id/upload", validateUserId, (_req, res) => {
    return res
        .set("Allow", "POST")
        .status(405)
        .json({ message: "Upload files with POST multipart/form-data using the 'file' field" });
});

router.post("/:id/upload", validateUserId, loadUser, (req, res, next) => {
    if (!cloudinaryConfigured) {
        return res.status(503).json({ message: "File uploads are not configured on the server" });
    }

    uploadSingleFile(req, res, next);
}, async (req, res, next) => {
    if (!req.file) {
        return res.status(400).json({ message: "Attach a file using the multipart field named 'file'" });
    }

    const user = req.user;
    const resourceType = req.file.mimetype.startsWith("image/") ||
        req.file.mimetype === "application/pdf"
        ? "image"
        : "raw";

    try {
        const result = await new Promise((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream(
                {
                    folder: "mern-app/users",
                    resource_type: resourceType
                },
                (error, uploadResult) => {
                    if (error) {
                        reject(error);
                    } else if (!uploadResult) {
                        reject(new Error("Cloudinary did not return an upload result"));
                    } else {
                        resolve(uploadResult);
                    }
                }
            );

            Readable.from([req.file.buffer]).pipe(uploadStream);
        });

        user.fileUrl = result.secure_url;
        user.filePublicId = result.public_id;
        user.fileName = req.file.originalname;
        user.fileMimeType = req.file.mimetype;
        await user.save();

        return res.status(200).json({
            message: "File uploaded successfully",
            fileUrl: result.secure_url,
            publicId: result.public_id,
            user
        });
    } catch (error) {
        return next(error);
    }
});

router.post("/", async (req, res) => {
    const userInput = getUserInput(req.body);
    if (!userInput) {
        return res.status(400).json({ message: "A user object is required" });
    }

    try {
        const user = await User.create(userInput);
        return res.status(201).json(user);
    } catch (error) {
        return sendError(res, error);
    }
});

router.get("/", async (_req, res) => {
    try {
        const users = await User.find();
        return res.status(200).json(users);
    } catch (error) {
        return sendError(res, error);
    }
});

router.get("/:id", validateUserId, async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json(user);
    } catch (error) {
        return sendError(res, error);
    }
});

router.put("/:id", validateUserId, async (req, res) => {
    const userInput = getUserInput(req.body);
    if (!userInput || Object.keys(userInput).length === 0) {
        return res.status(400).json({ message: "User fields are required" });
    }

    try {
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { $set: userInput },
            { new: true, runValidators: true }
        );

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json(user);
    } catch (error) {
        return sendError(res, error);
    }
});

router.patch("/:id", validateUserId, async (req, res) => {
    const userInput = getUserInput(req.body);
    if (!userInput || Object.keys(userInput).length === 0) {
        return res.status(400).json({ message: "User fields are required" });
    }

    try {
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { $set: userInput },
            { new: true, runValidators: true }
        );

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json(user);
    } catch (error) {
        return sendError(res, error);
    }
});

router.delete("/:id", validateUserId, async (req, res) => {
    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json({ message: "User deleted successfully" });
    } catch (error) {
        return sendError(res, error);
    }
});

export default router;