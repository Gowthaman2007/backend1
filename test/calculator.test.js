import { add, subtract, modulus } from "../utils/calculator.js";

describe("Calculator Tests", () => {
    test("addition of two numbers", () => {
        expect(add(2, 3)).toBe(5);
    });

    test("subtraction of two numbers", () => {
        expect(subtract(5, 3)).toBe(2);
    });

    test("addition with negative numbers", () => {
        expect(add(-2, -3)).toBe(-5);
    });

    test("subtraction resulting in a negative number", () => {
        expect(subtract(3, 5)).toBe(-2);
    });
    test("modulus of two numbers", () => {
        expect(modulus(10, 3)).toBe(1);
    });
});
