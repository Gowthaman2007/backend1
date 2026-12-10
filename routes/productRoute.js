import express from "express";
import mongoose from "mongoose";
import Product from "../model/Products.js";

const router = express.Router();
const productFields = ["name", "price", "category", "stock", "availability"];

function validateProductId(req, res, next) {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid product ID" });
    }

    next();
}

function getProductInput(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return null;
    }

    return Object.fromEntries(
        productFields
            .filter((field) => Object.hasOwn(body, field))
            .map((field) => [field, body[field]])
    );
}

function sendError(res, error) {
    if (error?.name === "ValidationError" || error?.name === "CastError") {
        return res.status(400).json({ message: "Invalid product data" });
    }

    return res.status(500).json({ message: "Internal server error" });
}

router.post("/", async (req, res) => {
    const productInput = getProductInput(req.body);
    if (!productInput) {
        return res.status(400).json({ message: "A product object is required" });
    }

    try {
        const product = await Product.create(productInput);
        return res.status(201).json(product);
    } catch (error) {
        return sendError(res, error);
    }
});

router.get("/", async (_req, res) => {
    try {
        const products = await Product.find().sort({ createdAt: -1 });
        return res.status(200).json(products);
    } catch (error) {
        return sendError(res, error);
    }
});

router.get("/:id", validateProductId, async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        return res.status(200).json(product);
    } catch (error) {
        return sendError(res, error);
    }
});

router.put("/:id", validateProductId, async (req, res) => {
    const productInput = getProductInput(req.body);
    if (!productInput || Object.keys(productInput).length === 0) {
        return res.status(400).json({ message: "Product fields are required" });
    }

    try {
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            { $set: productInput },
            { new: true, runValidators: true }
        );

        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        return res.status(200).json(product);
    } catch (error) {
        return sendError(res, error);
    }
});

router.delete("/:id", validateProductId, async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        return res.status(200).json({ message: "Product deleted successfully" });
    } catch (error) {
        return sendError(res, error);
    }
});

export default router;
