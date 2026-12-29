import { useState, useEffect, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import Auth from './Auth'
import './App.css'

// TYPES
type Priority = 'Low' | 'Medium' | 'High'
type Filter = 'All' | 'Active' | 'Completed'
type Page = 'overview' | 'tasks' | 'calendar' | 'settings'

type Task = {
  id: string
  title: string
  priority: Priority
  dueDate: string
  completed: boolean
}

// INITIAL EXAMPLE TASKS
const initialTasks: Task[] = [
  {
    id: '1',
    title: 'Finish project proposal',
    priority: 'High',
    dueDate: '2026-12-29',
    completed: false,
  },
  {
    id: '2',
    title: 'Review weekly goals',
    priority: 'Medium',
    dueDate: '2026-12-30',
    completed: false,
  },
  {
    id: '3',
    title: 'Organize workspace',
    priority: 'Low',
    dueDate: '2026-12-31',
    completed: true,
  },
]

function App() {
    // AUTHENTICATION
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error(error)
      }

      setSession(data.session)
      setAuthLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setAuthLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])
    // USER PROFILE
  const firstName = session?.user.user_metadata?.first_name || ''
  const lastName = session?.user.user_metadata?.last_name || ''

  const fullName = `${firstName} ${lastName}`.trim() || 'My Workspace'

  const initials = (
    `${firstName.charAt(0)}${lastName.charAt(0)}` || 'H'
  ).toUpperCase()
  // PROFILE EDITING
const [editFirstName, setEditFirstName] = useState(firstName)
const [editLastName, setEditLastName] = useState(lastName)
const [profileSaving, setProfileSaving] = useState(false)
const [profileMessage, setProfileMessage] = useState('')
const [profileError, setProfileError] = useState('')
// SAVE PROFILE
async function saveProfile() {
  setProfileSaving(true)
  setProfileMessage('')
  setProfileError('')

  try {
    const { error } = await supabase.auth.updateUser({
      data: {
        first_name: editFirstName.trim(),
        last_name: editLastName.trim(),
      },
    })

    if (error) throw error

    const { data } = await supabase.auth.getSession()
    setSession(data.session)

    setProfileMessage('Profile updated successfully!')
  } catch (error) {
    setProfileError(
      error instanceof Error ? error.message : 'Unable to update profile.'
    )
  } finally {
    setProfileSaving(false)
  }
}

useEffect(() => {
  setEditFirstName(firstName)
  setEditLastName(lastName)
}, [firstName, lastName])
  // LOAD SAVED TASKS
  const [tasks, setTasks] = useState<Task[]>(() => {
    const savedTasks = localStorage.getItem('deskflow-tasks')

    if (!savedTasks) return initialTasks

    try {
      const parsed: unknown = JSON.parse(savedTasks)
      return Array.isArray(parsed) ? parsed as Task[] : initialTasks
    } catch {
      return initialTasks
    }
  })

  // APPLICATION STATE
  const [activePage, setActivePage] = useState<Page>('overview')
  const [calendarDate, setCalendarDate] = useState(new Date())

const [selectedDate, setSelectedDate] = useState(
  new Date().toLocaleDateString('en-CA')
)
  const [newTask, setNewTask] = useState('')
  const [priority, setPriority] = useState<Priority>('Medium')
  const [dueDate, setDueDate] = useState('2026-12-29')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('All')

  // EDITING STATE
  const [editingTask, setEditingTask] = useState<Task | null>(null)

  // SAVE TASKS AUTOMATICALLY
  useEffect(() => {
    localStorage.setItem('deskflow-tasks', JSON.stringify(tasks))
  }, [tasks])

  // DASHBOARD STATISTICS
  const totalTasks = tasks.length
  const completedTasks = tasks.filter(task => task.completed).length
  const activeTasks = totalTasks - completedTasks

  const completionRate = totalTasks === 0
    ? 0
    : Math.round((completedTasks / totalTasks) * 100)
    // CALENDAR LOGIC

const calendarYear = calendarDate.getFullYear()
const calendarMonth = calendarDate.getMonth()

const firstDay = new Date(
  calendarYear,
  calendarMonth,
  1
).getDay()

const daysInMonth = new Date(
  calendarYear,
  calendarMonth + 1,
  0
).getDate()

const calendarDays = [
  ...Array(firstDay).fill(null),
  ...Array.from(
    { length: daysInMonth },
    (_, index) => index + 1
  )
]

function changeMonth(amount: number) {
  setCalendarDate(
    new Date(calendarYear, calendarMonth + amount, 1)
  )
}

function formatDate(day: number) {
  return `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

const selectedTasks = tasks.filter(
  task => task.dueDate === selectedDate
)

const today = new Date().toLocaleDateString('en-CA')

  // SEARCH AND FILTER
  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.title
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesFilter =
      filter === 'All' ||
      (filter === 'Active' && !task.completed) ||
      (filter === 'Completed' && task.completed)

    return matchesSearch && matchesFilter
  })

  // CREATE TASK
  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!newTask.trim()) return

    const task: Task = {
      id: crypto.randomUUID(),
      title: newTask.trim(),
      priority,
      dueDate,
      completed: false,
    }

    setTasks(current => [...current, task])
    setNewTask('')
    setPriority('Medium')
  }

  // COMPLETE TASK
  function toggleTask(id: string) {
    setTasks(current =>
      current.map(task =>
        task.id === id
          ? { ...task, completed: !task.completed }
          : task
      )
    )
  }

  // DELETE TASK
  function deleteTask(id: string) {
    setTasks(current => current.filter(task => task.id !== id))
  }

  // OPEN EDIT WINDOW
  function openEdit(task: Task) {
    setEditingTask({ ...task })
  }

  // SAVE EDITED TASK
  function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!editingTask || !editingTask.title.trim()) return

    setTasks(current =>
      current.map(task =>
        task.id === editingTask.id
          ? { ...editingTask, title: editingTask.title.trim() }
          : task
      )
    )

    setEditingTask(null)
  }
if (authLoading) {
  return (
    <div className="auth-page">
      <p>Loading Deskflow...</p>
    </div>
  )
}

if (!session) {
  return <Auth />
}

return (
  <div className="app-layout">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">D</div>
          <span>DeskFlow</span>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

<nav className="navigation">

  {/* OVERVIEW */}
  <button
    type="button"
    className={`nav-link ${activePage === 'overview' ? 'active' : ''}`}
    onClick={() => setActivePage('overview')}
  >
    <span>▦</span> Overview
  </button>

  {/* MY TASKS */}
  <button
    type="button"
    className={`nav-link ${activePage === 'tasks' ? 'active' : ''}`}
    onClick={() => setActivePage('tasks')}
  >
    <span>☑</span> My Tasks
  </button>

  {/* CALENDAR */}
  <button
    type="button"
    className={`nav-link ${activePage === 'calendar' ? 'active' : ''}`}
    onClick={() => setActivePage('calendar')}
  >
    <span>▦</span> Calendar
  </button>
  {/* SETTINGS */}
<button
  type="button"
  className={`nav-link ${activePage === 'settings' ? 'active' : ''}`}
  onClick={() => setActivePage('settings')}
>
  <span>⚙</span> Settings
</button>

</nav>

 <div className="sidebar-footer">
  <div className="avatar">{initials}</div>
  <div>
    <strong>{fullName}</strong>
    <span>Personal account</span>
  </div>
</div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        {/* HEADER */}
        <header className="topbar">

          <div>
<span className="breadcrumb">
  Workspace / {
    activePage === 'overview'
      ? 'Overview'
      : activePage === 'tasks'
        ? 'My Tasks'
        : activePage === 'calendar'
          ? 'Calendar'
          : 'Settings'
  }
</span>

<h1>
  {
    activePage === 'overview'
      ? 'Dashboard'
      : activePage === 'tasks'
        ? 'My Tasks'
        : activePage === 'calendar'
          ? 'Calendar'
          : 'Settings'
  }
</h1>
          </div>

          <div className="topbar-right">
            <span className="status-indicator"></span>
            <span>All changes are local</span>
          </div>

        </header>

        {/* OVERVIEW PAGE */}
        {activePage === 'overview' && (

          <section className="dashboard-section">

            <div className="welcome-section">
              <div>
                <h2>Welcome back!</h2>
                <p>Here's what's happening with your productivity.</p>
              </div>

              <span className="date-label">
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })}
              </span>
            </div>

            {/* STATISTICS */}
            <div className="stats-grid">

              <div className="stat-card">
                <div className="stat-heading">
                  <span>Total Tasks</span>
                  <span className="stat-icon purple">▦</span>
                </div>
                <strong className="stat-number">{totalTasks}</strong>
                <span className="stat-description">Tasks in your workspace</span>
              </div>

              <div className="stat-card">
                <div className="stat-heading">
                  <span>Completed</span>
                  <span className="stat-icon green">✓</span>
                </div>
                <strong className="stat-number">{completedTasks}</strong>
                <span className="stat-description">Tasks finished</span>
              </div>

              <div className="stat-card">
                <div className="stat-heading">
                  <span>In Progress</span>
                  <span className="stat-icon orange">◷</span>
                </div>
                <strong className="stat-number">{activeTasks}</strong>
                <span className="stat-description">Tasks remaining</span>
              </div>

              <div className="stat-card">
                <div className="stat-heading">
                  <span>Completion Rate</span>
                  <span className="stat-icon blue">↗</span>
                </div>
                <strong className="stat-number">{completionRate}%</strong>
                <span className="stat-description">Overall progress</span>
              </div>

            </div>

            {/* PROGRESS */}
            <div className="progress-card">

              <div className="progress-heading">
                <div>
                  <h3>Your productivity</h3>
                  <p>Track your overall task completion.</p>
                </div>

                <strong>{completionRate}%</strong>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${completionRate}%` }}
                ></div>
              </div>

            </div>

            {/* QUICK ACCESS */}
            <div className="tasks-section">
              <div className="section-heading">
                <h2>Ready to get productive?</h2>
                <p>Head to your tasks to manage your workload.</p>
              </div>

              <button
                type="button"
                className="add-button"
                onClick={() => setActivePage('tasks')}
              >
                View My Tasks →
              </button>
            </div>

          </section>

        )}

        {/* TASKS PAGE */}
        {activePage === 'tasks' && (

          <section className="tasks-section">

            <div className="section-heading">
              <div>
                <h2>My Tasks</h2>
                <p>Manage and organize your work.</p>
              </div>
            </div>

            {/* ADD TASK FORM */}
            <form className="task-form" onSubmit={addTask}>

              <input
                type="text"
                placeholder="What needs to get done?"
                value={newTask}
                onChange={event => setNewTask(event.target.value)}
                aria-label="New task title"
              />

              <select
                value={priority}
                onChange={event => setPriority(event.target.value as Priority)}
                aria-label="Task priority"
              >
                <option value="Low">Low priority</option>
                <option value="Medium">Medium priority</option>
                <option value="High">High priority</option>
              </select>

              <input
                type="date"
                value={dueDate}
                onChange={event => setDueDate(event.target.value)}
                aria-label="Task due date"
              />

              <button type="submit" className="add-button">
                + Add Task
              </button>

            </form>

            {/* TASK FILTERS */}
            <div className="task-toolbar">

              <div className="filter-buttons">
                {(['All', 'Active', 'Completed'] as Filter[]).map(option => (
                  <button
                    key={option}
                    type="button"
                    className={`filter-button ${filter === option ? 'selected' : ''}`}
                    onClick={() => setFilter(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>

              <input
                type="search"
                className="search-input"
                placeholder="Search tasks..."
                value={search}
                onChange={event => setSearch(event.target.value)}
                aria-label="Search tasks"
              />

            </div>

            {/* TASK LIST */}
            <div className="task-list">

              {filteredTasks.length === 0 ? (

                <div className="empty-state">
                  <span>✓</span>
                  <h3>No tasks found</h3>
                  <p>Try another search or create a new task.</p>
                </div>

              ) : (

                filteredTasks.map(task => (

                  <article className="task-item" key={task.id}>

                    <button
                      type="button"
                      className={`task-checkbox ${task.completed ? 'checked' : ''}`}
                      onClick={() => toggleTask(task.id)}
                      aria-label={task.completed ? 'Mark as active' : 'Complete task'}
                    >
                      {task.completed ? '✓' : ''}
                    </button>

                    <div className="task-details">
                      <strong className={task.completed ? 'completed-title' : ''}>
                        {task.title}
                      </strong>
                      <span>Due: {task.dueDate || 'No date'}</span>
                    </div>

                    <span className={`priority-badge ${task.priority.toLowerCase()}`}>
                      {task.priority}
                    </span>

                    <button
                      type="button"
                      className="edit-button"
                      onClick={() => openEdit(task)}
                      title="Edit task"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => deleteTask(task.id)}
                      aria-label={`Delete ${task.title}`}
                      title="Delete task"
                    >
                      ×
                    </button>

                  </article>

                ))

              )}

            </div>

            <div className="task-footer">
              Showing {filteredTasks.length} of {totalTasks} tasks
            </div>

          </section>

        )}

       
        {/* CALENDAR PAGE */}
        {activePage === 'calendar' && (

          <section className="calendar-section">

            <div className="calendar-toolbar">
              <div>
                <h2>Your Calendar</h2>
                <p>Stay on top of everything you need to do.</p>
              </div>

 
<div className="calendar-navigation">

  <button
    type="button"
    className="calendar-today-button"
    onClick={() => {
      setCalendarDate(new Date())
      setSelectedDate(today)
    }}
  >
    Today
  </button>

  <button
    type="button"
    className="calendar-nav-button"
    onClick={() => changeMonth(-1)}
  >
    ‹
  </button>

  <button
    type="button"
    className="calendar-nav-button"
    onClick={() => changeMonth(1)}
  >
    ›
  </button>

  <select
    className="calendar-year-select"
    value={calendarDate.getFullYear()}
    onChange={event => {
      const year = Number(event.target.value)
      setCalendarDate(new Date(year, calendarDate.getMonth(), 1))
    }}
  >
{Array.from(
  { length: 41 },
  (_, i) => calendarDate.getFullYear() - 20 + i
).map(year => (
  <option key={year} value={year}>
    {year}
  </option>
))}
  </select>

</div>
 </div>

            <div className="calendar-legend">
              <span><i className="legend-dot high-dot"></i> High priority</span>
              <span><i className="legend-dot medium-dot"></i> Medium priority</span>
              <span><i className="legend-dot low-dot"></i> Low priority</span>
            </div>

            <div className="calendar-grid">

              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                <div className="calendar-weekday" key={day}>
                  {day}
                </div>
              ))}

              {calendarDays.map((day, index) => {

                if (day === null) {
                  return <div key={`empty-${index}`} />
                }

                const date = formatDate(day)

                const dayTasks = tasks.filter(
                  task => task.dueDate === date
                )

                return (
                  <button
                    type="button"
                    key={date}
                    className={`calendar-day
                      ${today === date ? 'today' : ''}
                      ${selectedDate === date ? 'selected-day' : ''}
                    `}
                    onClick={() => setSelectedDate(date)}
                  >

                    <span className="calendar-day-number">
                      {day}
                    </span>

                    <div className="calendar-day-tasks">

                      {dayTasks.slice(0, 3).map(task => (
                        <span
                          key={task.id}
                          className={`calendar-task-dot ${task.priority.toLowerCase()} ${task.completed ? 'calendar-task-completed' : ''}`}
                        >
                          <span className="calendar-task-dot-label">
                            {task.title}
                          </span>
                        </span>
                      ))}

                      {dayTasks.length > 3 && (
                        <span className="calendar-more">
                          +{dayTasks.length - 3} more
                        </span>
                      )}

                    </div>

                  </button>
                )
              })}

            </div>

            <div className="calendar-details">

              <div className="calendar-details-header">
                <div>
                  <h3>
                    {new Date(`${selectedDate}T12:00:00`).toLocaleDateString('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})}
                  </h3>

                  <p>{selectedTasks.length} scheduled tasks</p>
                </div>

                {selectedDate === today && (
                  <span className="calendar-today-label">
                    TODAY
                  </span>
                )}
              </div>

              {selectedTasks.length === 0 ? (

                <div className="calendar-empty">
                  <span>✓</span>
                  <h3>Nothing scheduled!</h3>
                  <p>Enjoy the free time or add a task for this date.</p>

                  <button
                    type="button"
                    className="add-button"
                    onClick={() => {
                      setDueDate(selectedDate)
                      setActivePage('tasks')
                    }}
                  >
                    + Add a Task
                  </button>
                </div>

              ) : (

                <div className="calendar-task-list">

                  {selectedTasks.map(task => (

                    <div className="calendar-task-card" key={task.id}>

                      <button
                        type="button"
                        className={`task-checkbox ${task.completed ? 'checked' : ''}`}
                        onClick={() => toggleTask(task.id)}
                      >
                        {task.completed ? '✓' : ''}
                      </button>

                      <div className="task-details">
                        <strong className={task.completed ? 'completed-title' : ''}>
                          {task.title}
                        </strong>

                        <span>
                          {task.completed ? 'Completed' : 'Not completed'}
                        </span>
                      </div>

                      <span className={`priority-badge ${task.priority.toLowerCase()}`}>
                        {task.priority}
                      </span>

                    </div>

                  ))}

                </div>

              )}

            </div>

          </section>

        )}
{/* SETTINGS PAGE */}
{activePage === 'settings' && (
  <section className="settings-section">

    <div className="section-heading">
      <h2>Settings</h2>
      <p>Manage your account and preferences.</p>
    </div>

    <div className="settings-card">
      <h3>Profile Information</h3>
      <p>Manage your personal account details.</p>

      <div className="settings-profile">
        <div className="avatar">{initials}</div>

        <div>
          <strong>{fullName}</strong>
          <span>{session?.user.email}</span>
        </div>
      </div>

      <div className="profile-edit-form">

        <label>First Name</label>
        <input
          type="text"
          value={editFirstName}
          onChange={e => setEditFirstName(e.target.value)}
          placeholder="First name"
        />

        <label>Last Name</label>
        <input
          type="text"
          value={editLastName}
          onChange={e => setEditLastName(e.target.value)}
          placeholder="Last name"
        />

        {profileError && (
          <p className="profile-error">{profileError}</p>
        )}

        {profileMessage && (
          <p className="profile-success">{profileMessage}</p>
        )}

        <button
          type="button"
          className="add-button"
          onClick={saveProfile}
          disabled={profileSaving}
        >
          {profileSaving ? 'Saving...' : 'Save Changes'}
        </button>

      </div>
    </div>

  </section>
)}
</main>
      {/* EDIT TASK MODAL */}
      {editingTask && (

        <div
          className="modal-overlay"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setEditingTask(null)
            }
          }}
        >

          <div
            className="edit-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-modal-title"
          >

            <div className="modal-header">
              <div>
                <h2 id="edit-modal-title">Edit Task</h2>
                <p>Make changes to your task.</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setEditingTask(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form className="edit-form" onSubmit={saveEdit}>

              <label htmlFor="edit-title">Task name</label>
              <input
                id="edit-title"
                type="text"
                value={editingTask.title}
                onChange={event =>
                  setEditingTask({ ...editingTask, title: event.target.value })
                }
                required
                autoFocus
              />

              <label htmlFor="edit-priority">Priority</label>
              <select
                id="edit-priority"
                value={editingTask.priority}
                onChange={event =>
                  setEditingTask({
                    ...editingTask,
                    priority: event.target.value as Priority,
                  })
                }
              >
                <option value="Low">Low priority</option>
                <option value="Medium">Medium priority</option>
                <option value="High">High priority</option>
              </select>

              <label htmlFor="edit-date">Due date</label>
              <input
                id="edit-date"
                type="date"
                value={editingTask.dueDate}
                onChange={event =>
                  setEditingTask({ ...editingTask, dueDate: event.target.value })
                }
              />

              <div className="modal-actions">

                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setEditingTask(null)}
                >
                  Cancel
                </button>

                <button type="submit" className="add-button">
                  Save Changes
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  )
}

export default App
