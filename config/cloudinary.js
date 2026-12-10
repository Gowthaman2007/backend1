import dotenv from "dotenv";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { v2 as cloudinary } from "cloudinary";

dotenv.config();

const frontendEnvPath = fileURLToPath(
    new URL("../../mernstackproject/.env", import.meta.url)
);

if (existsSync(frontendEnvPath)) {
    dotenv.config({ path: frontendEnvPath });
}

const cloudinaryConfigured = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

export { cloudinaryConfigured };
export default cloudinary;
