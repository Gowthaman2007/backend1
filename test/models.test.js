import Product from "../model/Products.js";
import User from "../model/Users.js";

test("product schema validates required name, non-negative price, numeric stock, and availability", async () => {
    const missingName = new Product({ price: 2, stock: 1 });
    await expect(missingName.validate()).rejects.toHaveProperty("errors.name.kind", "required");

    const invalidProduct = new Product({
        name: "Keyboard",
        price: -1,
        stock: "not-a-number",
        availability: "Unavailable"
    });
    await expect(invalidProduct.validate()).rejects.toHaveProperty("errors.price.kind", "min");
    await expect(invalidProduct.validate()).rejects.toHaveProperty("errors.stock.name", "CastError");
    await expect(invalidProduct.validate()).rejects.toHaveProperty("errors.availability.kind", "enum");

    const validProduct = new Product({
        name: " Keyboard ",
        price: 0,
        stock: 3,
        availability: "Available"
    });
    await validProduct.validate();
    expect(validProduct.name).toBe("Keyboard");
});

test("user schema requires name and email and restricts roles", async () => {
    const invalidUser = new User({ name: "", email: "" });
    await expect(invalidUser.validate()).rejects.toHaveProperty("errors.name.kind", "required");
    await expect(invalidUser.validate()).rejects.toHaveProperty("errors.email.kind", "required");

    const invalidRole = new User({
        name: "A User",
        email: "person@example.com",
        role: "Owner"
    });
    await expect(invalidRole.validate()).rejects.toHaveProperty("errors.role.kind", "enum");

    const validUser = new User({
        name: "A User",
        email: " PERSON@example.com ",
        role: "Member"
    });
    await validUser.validate();
    expect(validUser.email).toBe("person@example.com");
    expect(User.schema.path("createdAt")).toBeDefined();
    expect(User.schema.indexes().some(([fields, options]) => fields.email === 1 && options.unique)).toBe(true);
});
