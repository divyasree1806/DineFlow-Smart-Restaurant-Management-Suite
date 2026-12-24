import crypto from "node:crypto";
import { connectDB, disconnectDB } from "../config/db.js";
import Table from "../models/Table.js";
import Inventory from "../models/Inventory.js";

const tables = [
  { tableNumber: "T1", capacity: 2, location: "Window Side" },
  { tableNumber: "T2", capacity: 2, location: "Window Side" },
  { tableNumber: "T3", capacity: 4, location: "Main Hall" },
  { tableNumber: "T4", capacity: 4, location: "Main Hall" },
  { tableNumber: "T5", capacity: 4, location: "Main Hall" },
  { tableNumber: "T6", capacity: 6, location: "Family Zone" },
  { tableNumber: "T7", capacity: 6, location: "Family Zone" },
  { tableNumber: "T8", capacity: 8, location: "Private Dining" },
  { tableNumber: "T9", capacity: 4, location: "Garden Patio" },
  { tableNumber: "T10", capacity: 10, location: "Celebration Lounge" },
];

const inventoryItems = [
  { name: "Basmati Rice", category: "Grains", quantity: 40, unit: "kg", minStockLevel: 10, supplier: "Deccan Grains Co.", purchasePrice: 120 },
  { name: "Fresh Paneer", category: "Dairy", quantity: 6, unit: "kg", minStockLevel: 8, supplier: "FarmFresh Dairy", purchasePrice: 360 },
  { name: "Tomatoes", category: "Vegetables", quantity: 22, unit: "kg", minStockLevel: 8, supplier: "Local Mandi", purchasePrice: 40 },
  { name: "Dosa Batter", category: "Batter", quantity: 14, unit: "L", minStockLevel: 10, supplier: "In-House Prep", purchasePrice: 65 },
  { name: "Assam Tea Leaves", category: "Beverages", quantity: 4, unit: "kg", minStockLevel: 5, supplier: "Upper Assam Estates", purchasePrice: 480 },
  { name: "Cooking Butter", category: "Dairy", quantity: 12, unit: "kg", minStockLevel: 4, supplier: "Amul Wholesale", purchasePrice: 520 },
];

const run = async () => {
  const connected = await connectDB();
  if (!connected) {
    console.error("[Seed Ops] Could not connect to MongoDB.");
    process.exit(1);
  }
  try {
    let tIns = 0;
    for (const t of tables) {
      const res = await Table.updateOne(
        { tableNumber: t.tableNumber },
        { $setOnInsert: { ...t, status: "available", isActive: true, qrToken: crypto.randomBytes(12).toString("hex") } },
        { upsert: true }
      );
      if (res.upsertedCount > 0) tIns += 1;
    }

    let iIns = 0;
    for (const item of inventoryItems) {
      const res = await Inventory.updateOne(
        { name: item.name },
        { $setOnInsert: item },
        { upsert: true }
      );
      if (res.upsertedCount > 0) iIns += 1;
    }

    console.log(
      `[Seed Ops] Tables: ${tIns} inserted (${await Table.countDocuments()} total). Inventory: ${iIns} inserted (${await Inventory.countDocuments()} total).`
    );
  } catch (err) {
    console.error("[Seed Ops] Error:", err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

run();
