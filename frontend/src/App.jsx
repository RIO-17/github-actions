import { useEffect, useState } from "react";

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.error || "Something went wrong.");
  }

  return response.status === 204 ? null : response.json();
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  async function loadTasks() {
    try {
      setTasks(await apiRequest("/api/tasks"));
      setMessage("");
      setIsError(false);
    } catch (error) {
      setMessage(error.message);
      setIsError(true);
    }
  }

  useEffect(() => {
    loadTasks();
  }, []);

  async function addTask(event) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setMessage("Enter a task before adding it.");
      setIsError(true);
      return;
    }

    try {
      await apiRequest("/api/tasks", {
        method: "POST",
        body: JSON.stringify({ title: trimmedTitle }),
      });
      setTitle("");
      setMessage("Task added.");
      setIsError(false);
      await loadTasks();
    } catch (error) {
      setMessage(error.message);
      setIsError(true);
    }
  }

  async function toggleTask(task) {
    try {
      await apiRequest(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ completed: !task.completed }),
      });
      await loadTasks();
    } catch (error) {
      setMessage(error.message);
      setIsError(true);
    }
  }

  async function deleteTask(id) {
    try {
      await apiRequest(`/api/tasks/${id}`, { method: "DELETE" });
      await loadTasks();
    } catch (error) {
      setMessage(error.message);
      setIsError(true);
    }
  }

  const remainingTasks = tasks.filter((task) => !task.completed).length;

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Taskboard home">
          <span className="brand-mark" aria-hidden="true">T</span>
          <span>taskboard</span>
        </a>
        <span className="topbar-label">A little progress, every day</span>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">YOUR WORKSPACE</p>
        <h1 id="page-title">Make room for<br /><span>what matters.</span></h1>
        <p className="intro-copy">A simple place to keep your next steps in sight.</p>
      </section>

      <section className="task-panel" aria-labelledby="tasks-heading">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">THE LIST</p>
            <h2 id="tasks-heading">Your tasks</h2>
          </div>
          <span className="task-count">
            {remainingTasks} {remainingTasks === 1 ? "task" : "tasks"} left
          </span>
        </div>

        <form className="task-form" onSubmit={addTask}>
          <label className="sr-only" htmlFor="task-title">Add a task</label>
          <input
            id="task-title"
            name="title"
            type="text"
            maxLength="200"
            placeholder="What needs doing?"
            autoComplete="off"
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <button type="submit">Add task <span aria-hidden="true">+</span></button>
        </form>

        <p className={`status-message${isError ? " is-error" : ""}`} role="status" aria-live="polite">
          {message}
        </p>
        <ul className="task-list" aria-label="Tasks">
          {tasks.map((task) => (
            <li className={`task-item${task.completed ? " is-complete" : ""}`} key={task.id}>
              <button
                className="task-toggle"
                type="button"
                aria-label={task.completed ? `Mark ${task.title} as not done` : `Complete ${task.title}`}
                aria-pressed={task.completed}
                onClick={() => toggleTask(task)}
              />
              <span className="task-title">{task.title}</span>
              <button
                className="task-delete"
                type="button"
                aria-label={`Remove ${task.title}`}
                onClick={() => deleteTask(task.id)}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
        {tasks.length === 0 && (
          <div className="empty-state">
            <span className="empty-icon" aria-hidden="true">✳</span>
            <p>Your list is clear.</p>
            <span>Add a task above to get started.</span>
          </div>
        )}
      </section>

      <footer>Small steps add up. You’ve got this.</footer>
    </main>
  );
}
