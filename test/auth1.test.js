import express from "express";
import request from "supertest";
import { jest } from "@jest/globals";

const findUser = jest.fn();

class MockAuthUser {
    static findOne(...args) {
        return findUser(...args);
    }
}

jest.unstable_mockModule("../models/Users.js", () => ({
    default: MockAuthUser
}));

const { default: authRoutes } = await import("../routes/authRoutes.js");
const app = express();
app.use(express.json());
app.use("/api/auth", authRoutes);

beforeAll(() => {
    process.env.JWT_SECRET = "test-secret-with-at-least-32-bytes-long";
});

beforeEach(() => {
    findUser.mockReset();
});

test("rejects login when the account does not exist", async () => {
    findUser.mockReturnValue({
        select: jest.fn().mockResolvedValue(null)
    });

    const response = await request(app)
        .post("/api/auth/login")
        .send({ email: "kodie@example.com", password: "password123" });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid email or password");
});

test("rejects login with invalid credentials before querying the database", async () => {
    const response = await request(app)
        .post("/api/auth/login")
        .send({ email: "not-an-email", password: "short" });

    expect(response.status).toBe(400);
    expect(findUser).not.toHaveBeenCalled();
});
