export default {
    testEnvironment: "node",
    testMatch: ["<rootDir>/test/**/*.test.js"],
    collectCoverageFrom: [
        "<rootDir>/**/*.{js,jsx}",
        "!<rootDir>/node_modules/**",
        "!<rootDir>/vendor/**"
    ],
    testPathIgnorePatterns: ["<rootDir>/node_modules/"],
    clearMocks: true
};
