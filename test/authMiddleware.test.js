import { authenticateToken } from "../middleware/authMiddleware.js";

function createResponse() {
    return {
        statusCode: undefined,
        body: undefined,
        status(statusCode) {
            this.statusCode = statusCode;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };
}

test("JWT middleware rejects requests without a bearer token", async () => {
    const res = createResponse();

    await authenticateToken({ get: () => undefined }, res, (error) => {
        expect(error).toBeUndefined();
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.message).toBe("A bearer token is required");
});

test("JWT middleware rejects tokens with an invalid signature", async () => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "test-secret-with-at-least-32-bytes-long";
    const res = createResponse();

    try {
        await authenticateToken({ get: () => "Bearer invalid.token.value" }, res, (error) => {
            expect(error).toBeUndefined();
        });
    } finally {
        if (previousSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = previousSecret;
        }
    }

    expect(res.statusCode).toBe(401);
    expect(res.body.message).toBe("Invalid or expired token");
});
