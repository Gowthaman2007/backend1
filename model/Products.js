import mongoose from "mongoose";

const ProductSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        price: {
            type: Number,
            min: 0
        },
        category: {
            type: String,
            trim: true
        },
        stock: {
            type: Number
        },
        availability: {
            type: String,
            enum: ["Available", "Out of Stock"],
            default: "Available"
        }
    },
    {
        timestamps: true
    }
);

const Product = mongoose.model("Product", ProductSchema);
export default Product;
