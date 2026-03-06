import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'

type Todo = {
  id: string
  text: string
  completed: boolean
  createdAt: number
}

type Filter = 'all' | 'active' | 'completed'

const STORAGE_KEY = 'todo-app:v1'

function makeId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

function loadTodos(): Todo[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((t) => t && typeof t === 'object')
      .map((t) => t as Partial<Todo>)
      .filter((t) => typeof t.id === 'string' && typeof t.text === 'string')
      .map((t) => ({
        id: t.id!,
        text: t.text!.trim(),
        completed: Boolean(t.completed),
        createdAt: typeof t.createdAt === 'number' ? t.createdAt : Date.now(),
      }))
      .filter((t) => t.text.length > 0)
  } catch {
    return []
  }
}

function App() {
  const [todos, setTodos] = useState<Todo[]>(() => loadTodos())
  const [filter, setFilter] = useState<Filter>('all')
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
    } catch {
      // ignore storage failures (private mode / quota / blocked)
    }
  }, [todos])

  const visibleTodos = useMemo(() => {
    if (filter === 'active') return todos.filter((t) => !t.completed)
    if (filter === 'completed') return todos.filter((t) => t.completed)
    return todos
  }, [filter, todos])

  const stats = useMemo(() => {
    const total = todos.length
    const completed = todos.reduce((acc, t) => acc + (t.completed ? 1 : 0), 0)
    const active = total - completed
    return { total, active, completed }
  }, [todos])

  function addTodo() {
    const text = draft.trim()
    if (!text) return
    const next: Todo = { id: makeId(), text, completed: false, createdAt: Date.now() }
    setTodos((prev) => [next, ...prev])
    setDraft('')
    inputRef.current?.focus()
  }

  function toggleTodo(id: string) {
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)))
  }

  function deleteTodo(id: string) {
    setTodos((prev) => prev.filter((t) => t.id !== id))
  }

  function clearCompleted() {
    setTodos((prev) => prev.filter((t) => !t.completed))
  }

  function toggleAll(nextCompleted: boolean) {
    setTodos((prev) => prev.map((t) => ({ ...t, completed: nextCompleted })))
  }

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">
          <div className="brandMark" aria-hidden="true" />
          <div>
            <div className="brandTitle">Todo Dashboard</div>
            <div className="brandSub">Fast, offline, and simple.</div>
          </div>
        </div>

        <div className="stats" aria-label="Todo statistics">
          <div className="stat">
            <div className="statLabel">Active</div>
            <div className="statValue">{stats.active}</div>
          </div>
          <div className="stat">
            <div className="statLabel">Completed</div>
            <div className="statValue">{stats.completed}</div>
          </div>
          <div className="stat">
            <div className="statLabel">Total</div>
            <div className="statValue">{stats.total}</div>
          </div>
        </div>
      </header>

      <main className="shell">
        <section className="panel">
          <div className="composer">
            <label className="srOnly" htmlFor="new-todo">
              Add a todo
            </label>
            <input
              id="new-todo"
              ref={inputRef}
              className="input"
              value={draft}
              placeholder="What do you want to get done?"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addTodo()
              }}
            />
            <button className="primaryBtn" onClick={addTodo}>
              Add
            </button>
          </div>

          <div className="controls">
            <div className="filters" role="tablist" aria-label="Todo filters">
              <button
                className={filter === 'all' ? 'chip chipActive' : 'chip'}
                onClick={() => setFilter('all')}
                role="tab"
                aria-selected={filter === 'all'}
              >
                All
              </button>
              <button
                className={filter === 'active' ? 'chip chipActive' : 'chip'}
                onClick={() => setFilter('active')}
                role="tab"
                aria-selected={filter === 'active'}
              >
                Active
              </button>
              <button
                className={filter === 'completed' ? 'chip chipActive' : 'chip'}
                onClick={() => setFilter('completed')}
                role="tab"
                aria-selected={filter === 'completed'}
              >
                Completed
              </button>
            </div>

            <div className="actions">
              <button
                className="ghostBtn"
                onClick={() => toggleAll(true)}
                disabled={todos.length === 0 || stats.active === 0}
              >
                Complete all
              </button>
              <button
                className="ghostBtn"
                onClick={() => toggleAll(false)}
                disabled={todos.length === 0 || stats.completed === 0}
              >
                Uncomplete all
              </button>
              <button className="dangerBtn" onClick={clearCompleted} disabled={stats.completed === 0}>
                Clear completed
              </button>
            </div>
          </div>

          <div className="list" role="list" aria-label="Todo list">
            {visibleTodos.length === 0 ? (
              <div className="empty">
                <div className="emptyTitle">No todos here.</div>
                <div className="emptySub">
                  {todos.length === 0 ? 'Add your first task above.' : 'Try a different filter.'}
                </div>
              </div>
            ) : (
              visibleTodos.map((t) => (
                <div className="row" role="listitem" key={t.id}>
                  <label className="todo">
                    <input
                      type="checkbox"
                      checked={t.completed}
                      onChange={() => toggleTodo(t.id)}
                      aria-label={t.completed ? `Mark "${t.text}" as not completed` : `Mark "${t.text}" as completed`}
                    />
                    <span className={t.completed ? 'todoText todoDone' : 'todoText'}>{t.text}</span>
                  </label>
                  <button className="iconBtn" onClick={() => deleteTodo(t.id)} aria-label={`Delete "${t.text}"`}>
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
