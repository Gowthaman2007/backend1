import mongoose from "mongoose";

const AdminSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
            maxlength: 100
        },
        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
            maxlength: 100
        },
        password: {
            type: String,
            required: true,
            minlength: 6,
            select: false
        }
    },
    {
        timestamps: true
    }
);

AdminSchema.set("toJSON", {
    transform: (_document, result) => {
        delete result.password;
        return result;
    }
});

const Admin = mongoose.model("Admin", AdminSchema);
export default Admin;
