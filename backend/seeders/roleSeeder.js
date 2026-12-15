import dotenv from "dotenv";
import connectDB from "../config/db.js";
import Role from "../models/Role.js";

dotenv.config();

const roles = [
  { name: "admin" },
  { name: "administrator" },
  { name: "teacher" },
  { name: "student" },
  { name: "parent" },
  { name: "user" },
  { name: "counselor" },
];

const importData = async () => {
  try {
    for (const role of roles) {
      await Role.updateOne({ name: role.name }, { $setOnInsert: role }, { upsert: true });
    }
    const created = await Role.find({ name: { $in: roles.map((r) => r.name) } });
    console.log("✅ Roles seeded:");
    created.forEach((r) => console.log(`   ${r.name} -> ${r._id}`));
    process.exit(0);
  } catch (error) {
    console.error(`Seeding failed: ${error.message}`);
    process.exit(1);
  }
};

const destroyData = async () => {
  await Role.deleteMany();
  console.log("🗑️  All roles removed");
  process.exit(0);
};

connectDB().then(() => {
  process.argv.includes("-d") ? destroyData() : importData();
});