import bcrypt from "bcryptjs";

const password = "myPassword123";
const hashedPassword = await bcrypt.hash(password, 12);

console.log("Password:", password);
console.log("Hashed password:", hashedPassword);