import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import MenuItem from "../models/MenuItem.js";
import { menuSeedData } from "../data/menuSeedData.js";

const runSeed = async () => {
  const connected = await connectDB();
  if (!connected) {
    console.error("[Seed] Could not connect to MongoDB. Check MONGODB_URI in backend/.env.");
    process.exit(1);
  }

  try {
    let created = 0;
    let updated = 0;

    for (const item of menuSeedData) {
      const result = await MenuItem.updateOne(
        { slug: item.slug },
        { $set: item },
        { upsert: true, runValidators: true }
      );
      if (result.upsertedCount > 0) created += 1;
      else if (result.modifiedCount > 0) updated += 1;
    }

    const total = await MenuItem.countDocuments();
    console.log(
      `[Seed] Menu seed complete: ${created} inserted, ${updated} updated, ${total} total items in DB.`
    );
  } catch (error) {
    console.error("[Seed] Failed to seed menu items:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

runSeed();
