import dotenv from "dotenv";    
dotenv.config();

import request from "supertest";
import mongoose from "mongoose";
import app from "../server.js";
import User from "../model/User.js";

beforeAll(async () => {
    // Connect to the test database
    await mongoose.connect(process.env.MONGO_URI);
});
afterEach(async () => {
    // Disconnect from the test database
    await User.deleteMany({});
});
afterAll(async () => {
    await mongoose.connection.close();
});
describe("Authentication API", () => {
    test("should register a new user", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .send({
                username: "kodie",
                email: "kodie@example.com",
                password: "password123"
            });
        expect(res.status).toBe(201);
        expect(res.body.message).toBe("User registered successfully");
        expect(res.body.user.email).toBe("kodie@example.com");
        const user = await User.findOne({ email: "kodie@example.com" });
        expect(user).not.toBeNull();
        expect(user.password).not.toBe("password123"); // Password should be hashed

    });
    test("should reject duplicate email registration", async () => {
        await request(app)
            .post("/api/auth/register")
            .send({
                username: "kodie",
                email: "kodie@example.com",
                password: "password123"
            });
        const res = await request(app)
            .post("/api/auth/register")
            .send({
                username: "kodie2",
                email: "kodie@example.com",
                password: "password456"
            });
        expect(res.status).toBe(400);
        expect(res.body.message).toBe("Email already exists");
    });
    describe("Authentication API", () => {
        test("should reject registration without password", async () => {
            const res = await request(app)
                .post("/api/auth/register")
                .send({
                    username: "kodie",
                    email: "kodie@example.com"
                });
            expect(res.status).toBe(400);
            expect(res.body.message).toBe("Password is required");
        });
    });
test("should reject duplicate email", async () => {
    // First, register a user
    await request(app)
        .post("/api/auth/register")
        .send({
            username: "kodie",
            email: "kodie@example.com",
            password: "password123"
        });
    // Then, try to register another user with the same email
    const res = await request(app)
        .post("/api/auth/register")
        .send({
            username: "kodie2",
            email: "kodie@example.com",
            password: "password456"
        });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Email already exists");
    expect(res.headers["set-cookie"]).toBeDefined();
    expect(res.headers["set-cookie"]).not.toBeFalsy();
});

