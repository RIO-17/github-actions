const express = require("express");
const path = require("node:path");
const { Pool } = require("pg");

require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

function createApp(pool, frontendDirectory = path.resolve(__dirname, "../frontend/dist")) {
  const app = express();

  app.use(express.json({ limit: "10kb" }));

  app.get("/api/health", async (request, response) => {
    await pool.query("SELECT 1");
    response.json({ status: "ok" });
  });

  app.get("/api/tasks", async (request, response) => {
    const result = await pool.query(
      "SELECT id, title, completed, created_at FROM tasks ORDER BY created_at DESC, id DESC",
    );
    response.json(result.rows);
  });

  app.post("/api/tasks", async (request, response) => {
    const title =
      typeof request.body?.title === "string" ? request.body.title.trim() : "";

    if (!title || title.length > 200) {
      response.status(400).json({
        error: "Title must be between 1 and 200 characters.",
      });
      return;
    }

    const result = await pool.query(
      "INSERT INTO tasks (title) VALUES ($1) RETURNING id, title, completed, created_at",
      [title],
    );
    response.status(201).json(result.rows[0]);
  });

  app.patch("/api/tasks/:id", async (request, response) => {
    const id = Number(request.params.id);
    const { completed } = request.body ?? {};

    if (!Number.isSafeInteger(id) || id < 1) {
      response.status(400).json({ error: "Task ID must be a positive integer." });
      return;
    }
    if (typeof completed !== "boolean") {
      response.status(400).json({ error: "Completed must be a boolean." });
      return;
    }

    const result = await pool.query(
      "UPDATE tasks SET completed = $1 WHERE id = $2 RETURNING id, title, completed, created_at",
      [completed, id],
    );
    if (result.rowCount === 0) {
      response.status(404).json({ error: "Task not found." });
      return;
    }
    response.json(result.rows[0]);
  });

  app.delete("/api/tasks/:id", async (request, response) => {
    const id = Number(request.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
      response.status(400).json({ error: "Task ID must be a positive integer." });
      return;
    }

    const result = await pool.query(
      "DELETE FROM tasks WHERE id = $1 RETURNING id",
      [id],
    );
    if (result.rowCount === 0) {
      response.status(404).json({ error: "Task not found." });
      return;
    }
    response.status(204).end();
  });

  app.use(express.static(frontendDirectory));

  app.use("/api", (request, response) => {
    response.status(404).json({ error: "API route not found." });
  });

  app.use((error, request, response, next) => {
    console.error(error);
    if (response.headersSent) {
      next(error);
      return;
    }

    const status = Number.isInteger(error.status) ? error.status : 500;
    response.status(status).json({
      error: status < 500 ? "Invalid request." : "Internal server error.",
    });
  });

  return app;
}

if (require.main === module) {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is required. Set it in your environment or .env file.");
    process.exitCode = 1;
  } else {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    const port = Number(process.env.PORT) || 3000;
    const server = createApp(pool).listen(port, () => {
      console.log(`Task app listening on port ${port}`);
    });

    const shutdown = () => {
      server.close(async (error) => {
        if (error) {
          console.error("Failed to close HTTP server:", error);
          process.exitCode = 1;
        }
        try {
          await pool.end();
        } catch (poolError) {
          console.error("Failed to close PostgreSQL pool:", poolError);
          process.exitCode = 1;
        }
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  }
}

module.exports = { createApp };
