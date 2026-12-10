import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            sparse: true,
            trim: true,
            lowercase: true
        },
        role: {
            type: String,
            enum: ["Admin", "Member"],
            default: "Member"
        },
        fileUrl: {
            type: String
        },
        filePublicId: {
            type: String
        },
        fileName: {
            type: String
        },
        fileMimeType: {
            type: String
        }
    },
    {
        timestamps: {
            createdAt: true,
            updatedAt: false
        }
    }
);

const User = mongoose.model("User", UserSchema);
export default User;