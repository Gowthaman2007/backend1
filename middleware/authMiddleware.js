import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import AuthUser from "../models/Users.js";

const jwtIssuer = "backend1";
const jwtAudience = "backend1-api";

function getJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
        throw new Error("JWT_SECRET must be set to a random value of at least 32 bytes.");
    }

    return secret;
}

export function createAuthToken(user) {
    return jwt.sign(
        { role: user.role, tokenVersion: user.tokenVersion },
        getJwtSecret(),
        {
            algorithm: "HS256",
            subject: user.id,
            expiresIn: "1h",
            issuer: jwtIssuer,
            audience: jwtAudience
        }
    );
}

export async function authenticateToken(req, res, next) {
    const authorization = req.get("authorization") || "";
    const match = /^Bearer\s+(\S+)$/i.exec(authorization);
    if (!match) {
        return res.status(401).json({ message: "A bearer token is required" });
    }

    let claims;
    try {
        claims = jwt.verify(match[1], getJwtSecret(), {
            algorithms: ["HS256"],
            issuer: jwtIssuer,
            audience: jwtAudience
        });
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
            return res.status(401).json({ message: "Invalid or expired token" });
        }

        return next(error);
    }

    if (
        !claims ||
        typeof claims !== "object" ||
        !mongoose.isValidObjectId(claims.sub) ||
        !Number.isInteger(claims.tokenVersion)
    ) {
        return res.status(401).json({ message: "Invalid or expired token" });
    }

    try {
        const user = await AuthUser.findById(claims.sub);
        if (!user || user.tokenVersion !== claims.tokenVersion) {
            return res.status(401).json({ message: "Invalid or expired token" });
        }

        req.authUser = user;
        return next();
    } catch (error) {
        return next(error);
    }
}

export default authenticateToken;
