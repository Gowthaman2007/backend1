import express from "express";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
import authRoutes from "./routes/authRoutes.js";
import adminRoute from "./routes/adminRoute.js";
import userRoute from "./routes/userRoute.js";
import productRoute from "./routes/productRoute.js";
import dotenv from "dotenv";
import helmet from "helmet";
import cors from "cors";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);
app.use("/api/admins", adminRoute);
app.use("/api/users", userRoute);
app.use("/api/products", productRoute);
app.use("/app", express.static(fileURLToPath(new URL("./frontend", import.meta.url))));

app.get("/", (_req, res) => {
    res.status(200).json({ message: "Backend API is running" });
});

app.use((req, res) => {
    res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((error, _req, res, _next) => {
    console.error("Request failed:", error);

    const status = Number(error.statusCode || error.status) || 500;
    const safeStatus = status >= 400 && status < 600 ? status : 500;
    const message = safeStatus < 500 ? "Invalid request" : "Internal server error";

    res.status(safeStatus).json({ message });
});

async function startServer() {
    if (!MONGO_URI) {
        throw new Error("MONGO_URI must be set in the backend environment.");
    }

    await mongoose.connect(MONGO_URI);
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

startServer().catch((error) => {
    console.error("Failed to start server:", error.message);
    process.exit(1);
});

export default app;