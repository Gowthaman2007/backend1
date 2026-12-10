import express from "express";
import bcrypt from "bcryptjs";
import AuthUser from "../models/Users.js";
import { authenticateToken, createAuthToken } from "../middleware/authMiddleware.js";

const router = express.Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const bcryptSaltRounds = 12;
const maxPasswordBytes = 72;
const maxLoginFailures = 5;
const loginLockoutMs = 5 * 60 * 1000;
const loginFailures = new Map();

function getLoginAttemptKey(req, body) {
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "<missing-email>";
    const ipAddress = req.ip || req.socket?.remoteAddress || "<unknown-ip>";
    return `${ipAddress}:${email}`;
}

function getLoginFailure(key) {
    const failure = loginFailures.get(key);
    if (!failure) return null;

    if (failure.lockedUntil && failure.lockedUntil <= Date.now()) {
        loginFailures.delete(key);
        return null;
    }

    return failure;
}

function getLockoutSeconds(failure) {
    return Math.max(1, Math.ceil((failure.lockedUntil - Date.now()) / 1000));
}

function sendLoginLockout(res, failure) {
    const retryAfter = getLockoutSeconds(failure);
    res.set("Retry-After", String(retryAfter));
    return res.status(429).json({
        message: "Too many failed login attempts. Please wait 5 minutes before trying again.",
        retryAfter
    });
}

function recordLoginFailure(key) {
    const failure = getLoginFailure(key) || { failures: 0, lockedUntil: 0 };
    failure.failures += 1;

    if (failure.failures >= maxLoginFailures) {
        failure.lockedUntil = Date.now() + loginLockoutMs;
    }

    loginFailures.set(key, failure);
    return failure.lockedUntil ? failure : null;
}

function getCredentials(body, includeName = false) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return null;
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (
        (includeName && !name) ||
        !emailPattern.test(email) ||
        password.length < 6 ||
        Buffer.byteLength(password, "utf8") > maxPasswordBytes
    ) {
        return null;
    }

    return { name, email, password };
}

function getPublicUser(user) {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
    };
}

function sendAuthError(error, res, next) {
    if (error?.code === 11000) {
        return res.status(409).json({ message: "An account with this email already exists" });
    }

    if (error?.name === "ValidationError") {
        return res.status(400).json({ message: "Invalid account data" });
    }

    return next(error);
}

router.post("/register", async (req, res, next) => {
    const credentials = getCredentials(req.body, true);
    if (!credentials) {
        return res.status(400).json({
            message: "Provide a name, valid email, and password of 6-72 UTF-8 bytes"
        });
    }

    try {
        const password = await bcrypt.hash(credentials.password, bcryptSaltRounds);
        const user = new AuthUser({
            name: credentials.name,
            email: credentials.email,
            password
        });
        const token = createAuthToken(user);
        await user.save();

        return res.status(201).json({
            token,
            user: getPublicUser(user)
        });
    } catch (error) {
        return sendAuthError(error, res, next);
    }
});

router.post("/login", async (req, res, next) => {
    const loginKey = getLoginAttemptKey(req, req.body);
    const existingFailure = getLoginFailure(loginKey);
    if (existingFailure?.lockedUntil) {
        return sendLoginLockout(res, existingFailure);
    }

    const credentials = getCredentials(req.body);
    if (!credentials) {
        const failure = recordLoginFailure(loginKey);
        if (failure) return sendLoginLockout(res, failure);

        return res.status(400).json({
            message: "Provide a valid email and password of 6-72 UTF-8 bytes"
        });
    }

    try {
        const user = await AuthUser.findOne({ email: credentials.email }).select("+password");
        if (!user || !(await bcrypt.compare(credentials.password, user.password))) {
            const failure = recordLoginFailure(loginKey);
            if (failure) return sendLoginLockout(res, failure);

            return res.status(401).json({ message: "Invalid email or password" });
        }

        loginFailures.delete(loginKey);

        return res.status(200).json({
            token: createAuthToken(user),
            user: getPublicUser(user)
        });
    } catch (error) {
        return sendAuthError(error, res, next);
    }
});

router.get("/me", authenticateToken, (req, res) => {
    return res.status(200).json({ user: getPublicUser(req.authUser) });
});

router.post("/logout", authenticateToken, async (req, res, next) => {
    try {
        req.authUser.tokenVersion += 1;
        await req.authUser.save();
        return res.status(200).json({ message: "Logged out successfully" });
    } catch (error) {
        return next(error);
    }
});

export default router;
