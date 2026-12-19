const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { createApp } = require("../index");

const tasks = [];
let nextId = 1;
let server;
let baseUrl;

const pool = {
  async query(sql, values = []) {
    if (sql === "SELECT 1") {
      return { rows: [{ "?column?": 1 }], rowCount: 1 };
    }
    if (sql.startsWith("SELECT id, title, completed, created_at FROM tasks")) {
      return { rows: [...tasks].reverse(), rowCount: tasks.length };
    }
    if (sql.startsWith("INSERT INTO tasks")) {
      const task = {
        id: nextId++,
        title: values[0],
        completed: false,
        created_at: "2026-01-01T00:00:00.000Z",
      };
      tasks.push(task);
      return { rows: [task], rowCount: 1 };
    }
    if (sql.startsWith("UPDATE tasks")) {
      const task = tasks.find((item) => item.id === values[1]);
      if (!task) {
        return { rows: [], rowCount: 0 };
      }
      task.completed = values[0];
      return { rows: [task], rowCount: 1 };
    }
    if (sql.startsWith("DELETE FROM tasks")) {
      const index = tasks.findIndex((item) => item.id === values[0]);
      if (index === -1) {
        return { rows: [], rowCount: 0 };
      }
      const [task] = tasks.splice(index, 1);
      return { rows: [{ id: task.id }], rowCount: 1 };
    }
    throw new Error(`Unexpected query: ${sql}`);
  },
};

before(async () => {
  server = createApp(pool).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("health and task list endpoints return JSON", async () => {
  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok" });

  const response = await fetch(`${baseUrl}/api/tasks`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), []);
});

test("tasks can be created, completed, listed, and deleted", async () => {
  const createdResponse = await fetch(`${baseUrl}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "  Practise CI/CD  " }),
  });
  assert.equal(createdResponse.status, 201);
  const created = await createdResponse.json();
  assert.equal(created.title, "Practise CI/CD");
  assert.equal(created.completed, false);

  const updateResponse = await fetch(`${baseUrl}/api/tasks/${created.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ completed: true }),
  });
  assert.equal(updateResponse.status, 200);
  assert.equal((await updateResponse.json()).completed, true);

  const listResponse = await fetch(`${baseUrl}/api/tasks`);
  assert.equal((await listResponse.json())[0].id, created.id);

  const deleteResponse = await fetch(`${baseUrl}/api/tasks/${created.id}`, {
    method: "DELETE",
  });
  assert.equal(deleteResponse.status, 204);
  assert.deepEqual(tasks, []);
});

test("invalid task input and missing tasks return useful status codes", async () => {
  const invalidResponse = await fetch(`${baseUrl}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "  " }),
  });
  assert.equal(invalidResponse.status, 400);

  const missingResponse = await fetch(`${baseUrl}/api/tasks/999`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ completed: true }),
  });
  assert.equal(missingResponse.status, 404);
});

test("unknown API routes return a JSON 404", async () => {
  const response = await fetch(`${baseUrl}/api/missing`);

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "API route not found." });
});
