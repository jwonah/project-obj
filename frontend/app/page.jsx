'use client'

import { useEffect, useMemo, useState } from "react"

export default function Page() {
  const apiBase = useMemo(() => {
    return process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
  }, [])

  const [tasks, setTasks] = useState([])
  const [newTitle, setNewTitle] = useState("")
  const [newDesc, setNewDesc] = useState("")
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState("")

  async function loadTasks() {
    setError("")
    setLoading(true)
    try {
      const res = await fetch(`${apiBase}/tasks`, { cache: "no-store" })
      if (!res.ok) throw new Error(`GET /tasks failed (${res.status})`)
      const data = await res.json()
      setTasks(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tasks")
    } finally {
      setLoading(false)
    }
  }

  async function addTask(e) {
    e.preventDefault()
    const task_title = newTitle.trim()
    const task_desc = newDesc.trim()
    if (!task_title) return

    setError("")
    setAdding(true)
    try {
      const res = await fetch(`${apiBase}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task_title, task_desc }),
      })
      if (!res.ok) throw new Error(`POST /tasks failed (${res.status})`)
      const data = await res.json()

      const record = data?.task ?? { task_title, task_desc }
      setTasks((prev) => [...prev, record])
      setNewTitle("")
      setNewDesc("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add task")
    } finally {
      setAdding(false)
    }
  }

  useEffect(() => {
    loadTasks()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiBase])

  return (
    <div className="page-root">
      <main className="page-card">
        <p className="eyebrow">Todo demo</p>
        <h1 className="page-title">Tasks</h1>
        <p className="description">
          Backend: <code>{apiBase}</code>
        </p>

        <form onSubmit={addTask} style={{ display: "grid", gap: 10 }}>
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Task title..."
            aria-label="Task title"
            style={{
              padding: "12px 14px",
              borderRadius: 12,
              border: "1px solid var(--border)",
              fontSize: 16,
            }}
          />
          <input
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Task description (optional)..."
            aria-label="Task description"
            style={{
              padding: "12px 14px",
              borderRadius: 12,
              border: "1px solid var(--border)",
              fontSize: 16,
            }}
          />
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="submit"
              disabled={adding}
              style={{
                padding: "12px 14px",
                borderRadius: 12,
                border: "1px solid var(--border)",
                background: "rgba(37, 99, 235, 0.1)",
                color: "var(--accent)",
                fontWeight: 700,
              }}
            >
              {adding ? "Adding..." : "Add task"}
            </button>
            <button
              type="button"
              onClick={loadTasks}
              disabled={loading}
              style={{
                padding: "12px 14px",
                borderRadius: 12,
                border: "1px solid var(--border)",
                background: "rgba(255, 255, 255, 0.7)",
                color: "var(--foreground)",
                fontWeight: 700,
              }}
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>
        </form>

        <div className="cta-row" style={{ alignItems: "center" }}>
          <span className="pill">{tasks.length} task(s)</span>
        </div>

        {error ? (
          <p className="description" style={{ color: "#b91c1c" }}>
            {error}
          </p>
        ) : null}

        {loading ? (
          <p className="description">Loading tasks...</p>
        ) : tasks.length === 0 ? (
          <p className="description">No tasks yet. Add your first one.</p>
        ) : (
          <ol style={{ margin: 0, paddingLeft: 18 }}>
            {tasks.map((t, idx) => {
              const title =
                typeof t === "string" ? t : t?.task_title ?? t?.text ?? String(t)
              const desc =
                typeof t === "string" ? "" : t?.task_desc ?? ""
              const id = typeof t === "object" && t ? t.task_id : null

              return (
                <li key={`${id ?? idx}-${title}`}>
                  <span style={{ fontWeight: 700 }}>{title}</span>
                  {desc ? (
                    <span className="description" style={{ display: "block" }}>
                      {desc}
                    </span>
                  ) : null}
                </li>
              )
            })}
          </ol>
        )}
      </main>
    </div>
  )
}

