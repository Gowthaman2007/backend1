const validRoles = new Set(["user", "admin"]);

export default function authorizeRoles(...allowedRoles) {
    if (
        allowedRoles.length === 0 ||
        allowedRoles.some((role) => !validRoles.has(role))
    ) {
        throw new TypeError("authorizeRoles requires one or more valid roles.");
    }

    return function roleAuthorization(req, res, next) {
        if (!req.authUser) {
            return res.status(401).json({ message: "Authentication is required" });
        }

        if (!allowedRoles.includes(req.authUser.role)) {
            return res.status(403).json({ message: "You are not allowed to access this resource" });
        }

        return next();
    };
}