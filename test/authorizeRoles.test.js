import authorizeRoles from "../routes/authorizeRoles.js";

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

test("role authorization rejects requests without an authenticated user", () => {
    const res = createResponse();

    authorizeRoles("admin")({}, res, () => {
        throw new Error("next should not be called");
    });

    expect(res.statusCode).toBe(401);
});

test("role authorization forbids authenticated users without the required role", () => {
    const res = createResponse();

    authorizeRoles("admin")({ authUser: { role: "user" } }, res, () => {
        throw new Error("next should not be called");
    });

    expect(res.statusCode).toBe(403);
});

test("role authorization allows an authenticated user with an allowed role", () => {
    const res = createResponse();
    let nextCalled = false;

    authorizeRoles("user", "admin")({ authUser: { role: "admin" } }, res, () => {
        nextCalled = true;
    });

    expect(nextCalled).toBe(true);
    expect(res.statusCode).toBeUndefined();
});

test("role authorization rejects invalid role configuration", () => {
    expect(() => authorizeRoles("owner")).toThrow(TypeError);
});
