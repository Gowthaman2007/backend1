import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },
        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
            maxlength: 254
        },
        password: {
            type: String,
            required: true,
            minlength: 6,
            select: false
        },
        role: {
            type: String,
            enum: ["user", "admin"],
            default: "user"
        },
        tokenVersion: {
            type: Number,
            default: 0,
            min: 0
        }
    },
    { timestamps: true }
);

userSchema.set("toJSON", {
    transform: (_document, result) => {
        delete result.password;
        return result;
    }
});

const AuthUser = mongoose.models.AuthUser || mongoose.model("AuthUser", userSchema);
export default AuthUser;
