require("dotenv").config({ path: require("node:path").resolve(__dirname, "../.env") });

const { readFile } = require("node:fs/promises");
const path = require("node:path");
const { Pool } = require("pg");

async function setupDatabase() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required. Set it in your environment or .env file.");
  }

  const schema = await readFile(
    path.resolve(__dirname, "../database/schema.sql"),
    "utf8",
  );
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    await pool.query(schema);
    console.log("Database schema is ready.");
  } finally {
    await pool.end();
  }
}

setupDatabase().catch((error) => {
  console.error("Database setup failed:", error);
  process.exitCode = 1;
});
