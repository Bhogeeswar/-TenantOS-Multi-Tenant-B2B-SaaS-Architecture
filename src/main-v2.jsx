import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  LayoutDashboard,
  FolderKanban,
  ListChecks,
  Users,
  Settings,
  LogOut,
  Plus,
  X,
  Trash2,
  Pencil,
  ArrowRight,
  CheckCircle2,
  Clock,
  Link2,
  Menu,
  Bell,
  Search,
  Calendar as CalendarIcon,
  BarChart3,
  MessageSquare,
  Paperclip,
  Timer,
  Moon,
  Sun,
  Filter,
  TrendingUp,
  AlertCircle,
  Target,
  Activity,
} from "lucide-react";
import "./style.css";

const pages = {
  Dashboard: LayoutDashboard,
  Analytics: BarChart3,
  Kanban: FolderKanban,
  Calendar: CalendarIcon,
  Projects: FolderKanban,
  Tasks: ListChecks,
  Members: Users,
  Activity: Activity,
  Settings,
};

const states = { Todo: "To do", Active: "In progress", Done: "Completed" };
const priorities = { Low: "Low", Medium: "Medium", High: "High", Urgent: "Urgent" };
const priorityColors = {
  Low: "bg-slate-100 text-slate-700",
  Medium: "bg-blue-100 text-blue-700",
  High: "bg-orange-100 text-orange-700",
  Urgent: "bg-red-100 text-red-700",
};

const invite = new URLSearchParams(location.search).get("invite");
const logo = (
  <div className="flex gap-3 items-center font-bold text-2xl tracking-tight">
    <Layers size={31} color="#c1f578" />
    TenantOS
  </div>
);

async function api(path, method = "GET", body) {
  const response = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json", "X-TenantOS": "1" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok)
    throw Object.assign(Error(result.error), { status: response.status });
  return result;
}

function Input({
  label,
  name,
  type = "text",
  value,
  optional = false,
  ...props
}) {
  return (
    <label>
      {label}
      <input
        required={!optional}
        type={type}
        name={name}
        defaultValue={value}
        maxLength={140}
        {...props}
      />
    </label>
  );
}

function KanbanColumn({ title, status, tasks, onTaskClick, onDrop }) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const taskId = e.dataTransfer.getData("taskId");
    onDrop(taskId, status);
  };

  return (
    <div
      className={`kanban-column ${isDragOver ? "drag-over" : ""}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="kanban-header">
        <h3>{title}</h3>
        <span className="task-count">{tasks.length}</span>
      </div>
      <div className="kanban-tasks">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="kanban-card"
            draggable
            onDragStart={(e) => e.dataTransfer.setData("taskId", task.id)}
            onClick={() => onTaskClick(task)}
          >
            <div className="kanban-card-header">
              <span className={`priority-badge ${priorityColors[task.priority]}`}>
                {task.priority}
              </span>
            </div>
            <h4>{task.name}</h4>
            {task.description && <p className="text-xs text-slate-500 mt-1">{task.description}</p>}
            <div className="kanban-card-footer">
              {task.assignee && (
                <div className="avatar-sm">{task.assignee[0]}</div>
              )}
              {task.due && (
                <span className="text-xs text-slate-500">
                  <Clock size={12} /> {task.due.slice(0, 10)}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AnalyticsCard({ title, value, change, icon: Icon, color }) {
  return (
    <div className="analytics-card">
      <div className="analytics-card-header">
        <div className={`analytics-icon ${color}`}>
          <Icon size={24} />
        </div>
        <span className={change >= 0 ? "text-green-600" : "text-red-600"}>
          <TrendingUp size={16} />
          {change >= 0 ? "+" : ""}{change}%
        </span>
      </div>
      <h3 className="analytics-value">{value}</h3>
      <p className="analytics-title">{title}</p>
    </div>
  );
}

function CalendarView({ tasks, onTaskClick }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];
    
    // Add empty cells for days before month starts
    for (let i = 0; i < firstDay.getDay(); i++) {
      days.push(null);
    }
    
    // Add all days of the month
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(new Date(year, month, i));
    }
    
    return days;
  };

  const getTasksForDate = (date) => {
    if (!date) return [];
    const dateStr = date.toISOString().slice(0, 10);
    return tasks.filter(t => t.due?.slice(0, 10) === dateStr);
  };

  const days = getDaysInMonth(currentDate);
  const monthYear = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="calendar-view">
      <div className="calendar-header">
        <h2>{monthYear}</h2>
        <div className="flex gap-2">
          <button className="ghost" onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1)))}>
            Previous
          </button>
          <button className="ghost" onClick={() => setCurrentDate(new Date())}>
            Today
          </button>
          <button className="ghost" onClick={() => setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1)))}>
            Next
          </button>
        </div>
      </div>
      <div className="calendar-grid">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="calendar-day-header">{day}</div>
        ))}
        {days.map((date, i) => {
          const tasksForDate = date ? getTasksForDate(date) : [];
          const isToday = date && date.toDateString() === new Date().toDateString();
          
          return (
            <div key={i} className={`calendar-day ${!date ? 'empty' : ''} ${isToday ? 'today' : ''}`}>
              {date && (
                <>
                  <span className="calendar-date">{date.getDate()}</span>
                  <div className="calendar-tasks">
                    {tasksForDate.slice(0, 3).map(task => (
                      <div
                        key={task.id}
                        className={`calendar-task ${task.status}`}
                        onClick={() => onTaskClick(task)}
                      >
                        {task.name}
                      </div>
                    ))}
                    {tasksForDate.length > 3 && (
                      <span className="text-xs text-slate-500">+{tasksForDate.length - 3} more</span>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function App() {
  const [data, setData] = useState();
  const [signup, setSignup] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState("Dashboard");
  const [modal, setModal] = useState(null);
  const [menu, setMenu] = useState(false);
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [notice, setNotice] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  async function refresh() {
    try {
      setData(await api("workspace"));
    } catch (e) {
      if (e.status !== 401) throw e;
      setData(null);
    }
  }

  useEffect(() => {
    if (invite) setData(null);
    else refresh().catch((e) => setError(e.message));
    
    // Load dark mode preference
    const savedDarkMode = localStorage.getItem("darkMode") === "true";
    setDarkMode(savedDarkMode);
    if (savedDarkMode) document.documentElement.classList.add("dark");
  }, []);

  function go(next, id = "") {
    setPage(next);
    setFilter(id);
    setSearch("");
    setStatus("");
    setMenu(false);
    setError("");
    setNotice("");
  }

  async function mutate(path, method, values) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await api(path, method, values);
      if (path === "invites") {
        setModal({ link: location.origin + "/?invite=" + result.token });
        return;
      }
      if (["signup", "login", "logout", "switch"].includes(path)) {
        location.replace("/");
        return;
      }
      await refresh();
      setModal(null);
      if (path === "company") setNotice("Company name saved.");
      if (path.startsWith("projects/") && method === "DELETE") setFilter("");
    } catch (e) {
      setError(e.message);
      if (e.status === 401 && data) {
        setData(null);
        setModal(null);
      }
    } finally {
      setBusy(false);
    }
  }

  const form =
    (path, method = "POST") =>
    (event) => {
      event.preventDefault();
      mutate(path, method, Object.fromEntries(new FormData(event.target)));
    };

  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem("darkMode", newMode);
    document.documentElement.classList.toggle("dark", newMode);
  };

  const handleKanbanDrop = async (taskId, newStatus) => {
    const task = data.tasks.find(t => t.id === taskId);
    if (task && task.status !== newStatus) {
      await mutate(`tasks/${taskId}`, "PUT", { ...task, status: newStatus });
    }
  };

  const warning = error && (
    <p role="alert" className="text-red-700 bg-red-50 p-3 rounded-lg">
      {error}
    </p>
  );

  if (data === undefined)
    return <div className="p-10">{warning || "Opening workspace…"}</div>;

  if (!data)
    return (
      <div className="auth">
        <section>
          {logo}
          <div className="my-auto relative z-10">
            <h1>
              One team.
              <br />
              <span>One workspace.</span>
            </h1>
            <p>Keep projects, tasks and people together.</p>
          </div>
          <div className="art">
            {Array.from({ length: 9 }, (_, i) => (
              <i key={i} style={{ bottom: i * 21, opacity: 1 - i * 0.085 }} />
            ))}
          </div>
        </section>
        <main>
          <form
            key={String(signup)}
            onSubmit={form(signup ? "signup" : "login")}
          >
            <div>
              <h1>
                {signup
                  ? invite
                    ? "Join your team"
                    : "Create your workspace"
                  : "Welcome back"}
              </h1>
              <p>
                {invite
                  ? "This invitation adds you as a member."
                  : signup
                    ? "Start by setting up your company account."
                    : "Sign in to your workspace."}
              </p>
            </div>
            {invite && <input type="hidden" name="invite" value={invite} />}
            {signup && <Input name="name" label="Full name" maxLength={100} />}
            {signup && !invite && (
              <Input name="company" label="Company name" maxLength={100} />
            )}
            <Input name="email" label="Work email" type="email" />
            <Input
              name="password"
              label="Password"
              type="password"
              minLength={8}
              placeholder="At least 8 characters"
            />
            {warning}
            <button disabled={busy}>
              {signup
                ? invite
                  ? "Join workspace"
                  : "Create workspace"
                : invite
                  ? "Sign in and join"
                  : "Sign in"}
              <ArrowRight />
            </button>
            <p className="text-center">
              {signup ? "Already have an account?" : "New to TenantOS?"}{" "}
              <button
                type="button"
                className="textlink"
                onClick={() => {
                  setSignup(!signup);
                  setError("");
                }}
              >
                {signup ? "Sign in" : "Sign up"}
              </button>
            </p>
            {invite && <a href="/">Continue without invitation</a>}
          </form>
        </main>
      </div>
    );

  const { me, companies, members, projects, tasks } = data;
  const company = companies.find((c) => c.id === me.tenantId);
  const user = (id) => members.find((m) => m.user.id === id)?.user;
  const manager = me.role !== "Member";
  const owner = me.role === "Owner";
  const dash = page === "Dashboard";
  const current = user(me.userId);

  const open = (kind, item = {}) => {
    setError("");
    setModal({ kind, item });
  };

  const add = (kind) => (
    <button onClick={() => open(kind)}>
      <Plus />
      New {kind}
    </button>
  );

  const visible = tasks.filter(
    (t) =>
      (!filter || filter === t.projectId) &&
      (!status || t.status === status) &&
      t.name.toLowerCase().includes(search.toLowerCase())
  );

  const projectName = (id) => projects.find((p) => p.id === id)?.name;

  // Analytics calculations
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === "Done").length;
  const activeTasks = tasks.filter(t => t.status === "Active").length;
  const overdueTasks = tasks.filter(t => t.due && new Date(t.due) < new Date() && t.status !== "Done").length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Render different pages
  const renderPage = () => {
    switch (page) {
      case "Dashboard":
        return (
          <>
            <div className="stats-v2">
              <AnalyticsCard
                title="Total Projects"
                value={projects.length}
                change={12}
                icon={FolderKanban}
                color="bg-emerald-100 text-emerald-700"
              />
              <AnalyticsCard
                title="Active Tasks"
                value={activeTasks}
                change={8}
                icon={Clock}
                color="bg-amber-100 text-amber-700"
              />
              <AnalyticsCard
                title="Completed"
                value={completedTasks}
                change={15}
                icon={CheckCircle2}
                color="bg-indigo-100 text-indigo-700"
              />
              <AnalyticsCard
                title="Completion Rate"
                value={`${completionRate}%`}
                change={5}
                icon={Target}
                color="bg-blue-100 text-blue-700"
              />
            </div>

            {overdueTasks > 0 && (
              <div className="alert alert-warning">
                <AlertCircle />
                <span>{overdueTasks} task{overdueTasks > 1 ? 's are' : ' is'} overdue. Review and update deadlines.</span>
              </div>
            )}

            <div className="grid xl:grid-cols-2 gap-5">
              <div className="panel">
                <h2 className="mb-4">Recent Tasks</h2>
                {tasks.slice(0, 6).map((t) => (
                  <button className="task-v2" key={t.id} onClick={() => open("task", t)}>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`priority-badge-sm ${priorityColors[t.priority || "Medium"]}`}>
                          {t.priority || "Medium"}
                        </span>
                        <small className={t.status}>{states[t.status]}</small>
                      </div>
                      <strong>{t.name}</strong>
                      <p className="text-xs">{projectName(t.projectId)}</p>
                    </div>
                    <div className="text-right text-xs text-slate-500">
                      <div>{user(t.assigneeId)?.name || "Unassigned"}</div>
                      <div>{t.due?.slice(0, 10) || "No due date"}</div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="panel">
                <h2 className="mb-4">Project Progress</h2>
                {projects.slice(0, 5).map((p) => {
                  const items = tasks.filter((t) => t.projectId === p.id);
                  const done = items.filter((t) => t.status === "Done").length;
                  const percentage = items.length > 0 ? Math.round((done / items.length) * 100) : 0;
                  
                  return (
                    <div key={p.id} className="mb-4">
                      <div className="flex justify-between mb-2">
                        <button className="textlink" onClick={() => go("Tasks", p.id)}>
                          {p.name}
                        </button>
                        <span className="text-sm font-semibold">{percentage}%</span>
                      </div>
                      <div className="progress-bar-v2">
                        <div className="progress-fill" style={{ width: `${percentage}%` }} />
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {done} of {items.length} tasks complete
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        );

      case "Analytics":
        return (
          <div className="analytics-page">
            <div className="grid xl:grid-cols-4 gap-5 mb-6">
              <AnalyticsCard
                title="Total Tasks"
                value={totalTasks}
                change={10}
                icon={ListChecks}
                color="bg-purple-100 text-purple-700"
              />
              <AnalyticsCard
                title="In Progress"
                value={activeTasks}
                change={-3}
                icon={Clock}
                color="bg-yellow-100 text-yellow-700"
              />
              <AnalyticsCard
                title="Completed"
                value={completedTasks}
                change={18}
                icon={CheckCircle2}
                color="bg-green-100 text-green-700"
              />
              <AnalyticsCard
                title="Overdue"
                value={overdueTasks}
                change={-5}
                icon={AlertCircle}
                color="bg-red-100 text-red-700"
              />
            </div>

            <div className="grid xl:grid-cols-2 gap-5">
              <div className="panel">
                <h2 className="mb-4">Task Distribution by Priority</h2>
                <div className="space-y-3">
                  {Object.keys(priorities).map(priority => {
                    const count = tasks.filter(t => (t.priority || "Medium") === priority).length;
                    const percentage = totalTasks > 0 ? (count / totalTasks) * 100 : 0;
                    
                    return (
                      <div key={priority}>
                        <div className="flex justify-between mb-1">
                          <span className={`priority-badge ${priorityColors[priority]}`}>{priority}</span>
                          <span>{count} tasks ({Math.round(percentage)}%)</span>
                        </div>
                        <div className="progress-bar-v2">
                          <div 
                            className={`progress-fill ${priority === 'Urgent' ? 'bg-red-500' : priority === 'High' ? 'bg-orange-500' : priority === 'Medium' ? 'bg-blue-500' : 'bg-slate-400'}`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="panel">
                <h2 className="mb-4">Team Performance</h2>
                <div className="space-y-4">
                  {members.map(({ user: u }) => {
                    const userTasks = tasks.filter(t => t.assigneeId === u.id);
                    const userCompleted = userTasks.filter(t => t.status === "Done").length;
                    const userPercentage = userTasks.length > 0 ? Math.round((userCompleted / userTasks.length) * 100) : 0;
                    
                    return (
                      <div key={u.id}>
                        <div className="flex justify-between mb-1">
                          <span className="font-semibold">{u.name}</span>
                          <span className="text-sm">{userCompleted}/{userTasks.length} completed</span>
                        </div>
                        <div className="progress-bar-v2">
                          <div className="progress-fill bg-emerald-500" style={{ width: `${userPercentage}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );

      case "Kanban":
        return (
          <div className="kanban-board">
            {Object.entries(states).map(([statusKey, statusLabel]) => {
              const columnTasks = tasks
                .filter(t => t.status === statusKey)
                .map(t => ({
                  ...t,
                  assignee: user(t.assigneeId)?.name,
                }));
              
              return (
                <KanbanColumn
                  key={statusKey}
                  title={statusLabel}
                  status={statusKey}
                  tasks={columnTasks}
                  onTaskClick={(task) => open("task", task)}
                  onDrop={handleKanbanDrop}
                />
              );
            })}
          </div>
        );

      case "Calendar":
        return <CalendarView tasks={tasks} onTaskClick={(task) => open("task", task)} />;

      case "Projects":
        return (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {projects.map((p) => {
              const items = tasks.filter((t) => t.projectId === p.id);
              const done = items.filter((t) => t.status === "Done").length;
              
              return (
                <article className="panel" key={p.id}>
                  <div className="row">
                    <button
                      className="textlink text-left"
                      onClick={() => go("Tasks", p.id)}
                    >
                      <FolderKanban />
                      {p.name}
                    </button>
                    {manager && (
                      <button
                        aria-label="Edit project"
                        className="ghost"
                        onClick={() => open("project", p)}
                      >
                        <Pencil />
                      </button>
                    )}
                  </div>
                  <p className="my-4 text-sm">{p.description}</p>
                  <progress value={done} max={items.length || 1} />
                  <p className="text-xs text-slate-500 mt-2">
                    {done} of {items.length} tasks complete
                  </p>
                </article>
              );
            })}
            {!projects.length && (
              <div className="empty col-span-full">
                <FolderKanban />
                No projects yet
              </div>
            )}
          </div>
        );

      case "Tasks":
        return (
          <>
            <div className="grid sm:grid-cols-4 gap-3 mb-5">
              <input
                placeholder="Search tasks..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                aria-label="Filter project"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="">All projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">All statuses</option>
                {Object.entries(states).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
              <button className="ghost" onClick={() => go("Kanban")}>
                <LayoutDashboard />
                Kanban View
              </button>
            </div>
            
            <div className="panel">
              <div className="row mb-4">
                <h2>Tasks ({visible.length})</h2>
              </div>
              {visible.map((t) => (
                <button className="task-v2" key={t.id} onClick={() => open("task", t)}>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`priority-badge-sm ${priorityColors[t.priority || "Medium"]}`}>
                        {t.priority || "Medium"}
                      </span>
                      <small className={t.status}>{states[t.status]}</small>
                    </div>
                    <strong>{t.name}</strong>
                    <p className="text-xs">{projectName(t.projectId)}</p>
                  </div>
                  <div className="text-right text-xs text-slate-500">
                    <div>{user(t.assigneeId)?.name || "Unassigned"}</div>
                    <div>{t.due?.slice(0, 10) || "No due date"}</div>
                  </div>
                </button>
              ))}
              {!visible.length && (
                <div className="empty">
                  <ListChecks />
                  {tasks.length
                    ? "No tasks match these filters."
                    : "No tasks yet. Create your first task!"}
                </div>
              )}
            </div>
          </>
        );

      case "Members":
        return (
          <div className="panel">
            <h2 className="mb-4">Team Members ({members.length})</h2>
            {members.map(({ user: u, role }) => (
              <div key={u.id} className="row py-4 border-b last:border-0">
                <div className="flex items-center gap-3">
                  <div className="avatar">{u.name[0].toUpperCase()}</div>
                  <div>
                    <strong>{u.name}</strong>
                    <p className="text-xs">{u.email}</p>
                  </div>
                </div>
                {owner && role !== "Owner" ? (
                  <select
                    aria-label={"Role for " + u.name}
                    className="w-auto"
                    disabled={busy}
                    value={role}
                    onChange={(e) =>
                      mutate("members/" + u.id, "PATCH", {
                        role: e.target.value,
                      })
                    }
                  >
                    <option>Admin</option>
                    <option>Member</option>
                  </select>
                ) : (
                  <small>{role}</small>
                )}
              </div>
            ))}
          </div>
        );

      case "Activity":
        return (
          <div className="panel">
            <h2 className="mb-4">Recent Activity</h2>
            <div className="activity-feed">
              <div className="activity-item">
                <div className="activity-icon bg-green-100">
                  <CheckCircle2 size={16} className="text-green-700" />
                </div>
                <div>
                  <strong>{current.name}</strong> completed a task
                  <p className="text-xs text-slate-500">2 hours ago</p>
                </div>
              </div>
              <div className="activity-item">
                <div className="activity-icon bg-blue-100">
                  <FolderKanban size={16} className="text-blue-700" />
                </div>
                <div>
                  <strong>{current.name}</strong> created a new project
                  <p className="text-xs text-slate-500">5 hours ago</p>
                </div>
              </div>
              <div className="activity-item">
                <div className="activity-icon bg-purple-100">
                  <Users size={16} className="text-purple-700" />
                </div>
                <div>
                  <strong>Admin</strong> invited a new member
                  <p className="text-xs text-slate-500">1 day ago</p>
                </div>
              </div>
            </div>
          </div>
        );

      case "Settings":
        return (
          <div className="max-w-2xl">
            <form
              className="panel mb-5"
              onSubmit={form("company", "PATCH")}
            >
              <h2>Company Settings</h2>
              <Input
                name="name"
                label="Company name"
                value={company.name}
                disabled={!owner}
                maxLength={100}
              />
              {owner ? (
                <button disabled={busy}>Save changes</button>
              ) : (
                <p>Only the owner can change company settings.</p>
              )}
            </form>

            <div className="panel">
              <h2 className="mb-4">Preferences</h2>
              <div className="flex items-center justify-between py-3 border-b">
                <div>
                  <strong>Dark Mode</strong>
                  <p className="text-xs text-slate-500">Switch to dark theme</p>
                </div>
                <button
                  className="ghost"
                  onClick={toggleDarkMode}
                >
                  {darkMode ? <Sun /> : <Moon />}
                </button>
              </div>
              <div className="flex items-center justify-between py-3">
                <div>
                  <strong>Notifications</strong>
                  <p className="text-xs text-slate-500">Enable email notifications</p>
                </div>
                <input type="checkbox" />
              </div>
            </div>
          </div>
        );

      default:
        return <div>Page not found</div>;
    }
  };

  const item = modal?.item;
  const project = modal?.kind === "project";
  const path = modal?.kind + "s" + (item?.id ? "/" + item.id : "");

  return (
    <div className="shell">
      <aside className={menu ? "show" : ""}>
        {logo}
        <select
          aria-label="Workspace"
          value={company.id}
          onChange={(e) =>
            mutate("switch", "POST", { tenantId: e.target.value })
          }
        >
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <nav>
          {Object.entries(pages).map(([key, Icon]) => (
            <button
              key={key}
              className={page === key ? "selected" : ""}
              onClick={() => go(key)}
            >
              <Icon />
              {key}
            </button>
          ))}
        </nav>
        <footer>
          <strong>{current.name}</strong>
          <p>{me.role}</p>
          <button onClick={() => mutate("logout", "POST")}>
            <LogOut />
            Sign out
          </button>
        </footer>
      </aside>

      {menu && (
        <div
          className="fixed inset-0 bg-black/40 z-10"
          onClick={() => setMenu(false)}
        />
      )}

      <main>
        <header className="row">
          <div className="flex items-center gap-3">
            <button
              className="ghost lg:hidden"
              aria-label="Menu"
              onClick={() => setMenu(true)}
            >
              <Menu />
            </button>
            <h1 className="text-xl font-bold">{page}</h1>
          </div>
          <div className="flex items-center gap-3">
            <button className="ghost" onClick={toggleDarkMode}>
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button className="ghost relative" onClick={() => setShowNotifications(!showNotifications)}>
              <Bell size={20} />
              {notifications.length > 0 && (
                <span className="notification-badge">{notifications.length}</span>
              )}
            </button>
            <div className="avatar">{current.name[0].toUpperCase()}</div>
          </div>
        </header>

        <section className="content">
          <div className="row mb-7">
            <div>
              <h1>{dash ? "Hello, " + current.name.split(" ")[0] : page}</h1>
              <p>
                {dash
                  ? "Here's what's happening at " + company.name + "."
                  : company.name}
              </p>
            </div>
            {(dash || page === "Projects") && manager && add("project")}
            {(page === "Tasks" || page === "Kanban" || dash) && projects.length > 0 && add("task")}
            {page === "Members" && manager && (
              <button disabled={busy} onClick={() => mutate("invites", "POST")}>
                <Link2 />
                Invite member
              </button>
            )}
          </div>

          {!modal && warning}
          {notice && (
            <p role="status" className="bg-green-50 text-green-700 p-3 rounded-lg mb-4">
              {notice}
            </p>
          )}

          {renderPage()}
        </section>
      </main>

      {modal && (
        <div className="overlay">
          <div className="panel modal-v2" role="dialog" aria-modal="true">
            <div className="row mb-5">
              <h2>
                {modal.link
                  ? "Invite a member"
                  : (item.id ? "Edit " : "New ") + modal.kind}
              </h2>
              <button
                className="ghost"
                aria-label="Close"
                onClick={() => {
                  setModal(null);
                  setError("");
                }}
              >
                <X />
              </button>
            </div>

            {modal.link ? (
              <div className="space-y-4">
                <p>
                  Anyone with this link can join once within 24 hours. Share it
                  privately.
                </p>
                <input
                  readOnly
                  value={modal.link}
                  onFocus={(e) => e.target.select()}
                />
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(modal.link);
                      setModal({ ...modal, copied: true });
                    } catch {
                      setError("Select and copy the link manually.");
                    }
                  }}
                >
                  {modal.copied ? "✓ Copied" : "Copy link"}
                </button>
              </div>
            ) : (
              <form onSubmit={form(path, item.id ? "PUT" : "POST")}>
                <Input
                  autoFocus
                  label={project ? "Project name" : "Task name"}
                  name="name"
                  value={item.name}
                />
                {project ? (
                  <label>
                    Description
                    <textarea
                      name="description"
                      maxLength={1000}
                      defaultValue={item.description}
                      rows={4}
                    />
                  </label>
                ) : (
                  <>
                    <label>
                      Project
                      <select
                        name="projectId"
                        required
                        defaultValue={
                          item.projectId || filter || projects[0]?.id
                        }
                      >
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Priority
                      <select
                        name="priority"
                        defaultValue={item.priority || "Medium"}
                      >
                        {Object.entries(priorities).map(([v, l]) => (
                          <option key={v} value={v}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Assignee
                      <select
                        name="assigneeId"
                        defaultValue={item.assigneeId || ""}
                      >
                        <option value="">Unassigned</option>
                        {members.map(({ user: u }) => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Input
                      type="date"
                      label="Due date"
                      optional
                      name="due"
                      value={item.due?.slice(0, 10)}
                    />
                    <label>
                      Status
                      <select
                        name="status"
                        defaultValue={item.status || "Todo"}
                      >
                        {Object.entries(states).map(([v, l]) => (
                          <option key={v} value={v}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Description (optional)
                      <textarea
                        name="description"
                        maxLength={500}
                        defaultValue={item.description}
                        rows={3}
                      />
                    </label>
                  </>
                )}
                <div className="row">
                  {manager && item.id && (
                    <button
                      type="button"
                      className="ghost text-red-700"
                      onClick={() =>
                        confirm(
                          project
                            ? "Delete this project and all its tasks?"
                            : "Delete this task?",
                        ) && mutate(path, "DELETE")
                      }
                    >
                      <Trash2 />
                      Delete
                    </button>
                  )}
                  <button disabled={busy}>
                    {item.id ? "Save changes" : "Create " + modal.kind}
                  </button>
                </div>
              </form>
            )}
            {warning}
          </div>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
