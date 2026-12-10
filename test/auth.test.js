import express from "express";
import request from "supertest";
import { jest } from "@jest/globals";

const saveUser = jest.fn();

class MockAuthUser {
    constructor(fields) {
        Object.assign(this, fields);
        this.id = "user-id";
        this.role = "user";
        this.tokenVersion = 0;
    }

    save() {
        return saveUser(this);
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
    saveUser.mockReset();
});

test("registers a user with a normalized email and hashed password", async () => {
    saveUser.mockResolvedValue(undefined);

    const response = await request(app)
        .post("/api/auth/register")
        .send({
            name: "  Kodie  ",
            email: "Kodie@example.com",
            password: "password123"
        });

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
        id: "user-id",
        name: "Kodie",
        email: "kodie@example.com",
        role: "user"
    });
    expect(response.body.user.password).toBeUndefined();
    expect(saveUser).toHaveBeenCalledTimes(1);
    expect(saveUser.mock.calls[0][0].password).not.toBe("password123");
});

test("rejects registration with invalid credentials", async () => {
    const response = await request(app)
        .post("/api/auth/register")
        .send({ name: "Kodie", email: "not-an-email", password: "short" });

    expect(response.status).toBe(400);
    expect(saveUser).not.toHaveBeenCalled();
});

test("reports duplicate email registration", async () => {
    saveUser.mockRejectedValue({ code: 11000 });

    const response = await request(app)
        .post("/api/auth/register")
        .send({
            name: "Kodie",
            email: "kodie@example.com",
            password: "password123"
        });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe("An account with this email already exists");
});
