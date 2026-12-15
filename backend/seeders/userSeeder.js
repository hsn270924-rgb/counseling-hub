import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Role from "../models/Role.js";

dotenv.config();

const users = [
  { username: "Admin", email: "admin@gmail.com", password: "password123", roleName: "admin" },
  { username: "Counselor", email: "counselor@gmail.com", password: "password123", roleName: "counselor" },
  { username: "DemoUser", email: "user@gmail.com", password: "password123", roleName: "user" },
];

const hashUsers = async () => {
  return Promise.all(
    users.map(async (u) => {
      // Look up the role's actual _id from the roles collection - this is
      // the ObjectId the schema actually wants in role_id, not the name string.
      const role = await Role.findOne({ name: u.roleName.toLowerCase() });
      if (!role) {
        throw new Error(`Role "${u.roleName}" not found - run "npm run seed:roles" first`);
      }

      const salt = await bcrypt.genSalt(10);
      return {
        username: u.username,
        email: u.email,
        password: await bcrypt.hash(u.password, salt),
        role_id: role._id, // <- this is what the schema actually needs
      };
    })
  );
};

const importData = async () => {
  try {
    const hashed = await hashUsers();
    for (const user of hashed) {
      await User.updateOne(
        { email: user.email },
        { $setOnInsert: user },
        { upsert: true }
      );
    }
    console.log("✅ Users seeded successfully");
    process.exit(0);
  } catch (error) {
    console.error(`Seeding failed: ${error.message}`);
    process.exit(1);
  }
};

const destroyData = async () => {
  await User.deleteMany();
  console.log("🗑️  All users removed");
  process.exit(0);
};

connectDB().then(() => {
  process.argv.includes("-d") ? destroyData() : importData();
});