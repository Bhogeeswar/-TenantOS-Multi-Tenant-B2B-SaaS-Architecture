import Chat from "./Chat.jsx";
import { Report } from "./Tools.jsx";
import {
  Security,
  Audit,
  Password,
  Code,
  Usage,
  Finder,
  Branding,
} from "./Tools.jsx";
import { ShieldCheck, CreditCard, Gauge } from "lucide-react";
import Portal from "./Portal.jsx";
import { Overview, Cards, metrics, dateKey } from "./Overview.jsx";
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
  MessagesSquare,
} from "lucide-react";
import "./style.css";
import "@fontsource-variable/inter/index.css";
import "./refresh.css";
import "./suite.css";
import "./polish.css";
import { AuthFrame, home } from "./Platform.jsx";

const pages = {
  Dashboard: LayoutDashboard,
  Analytics: BarChart3,
  Kanban: FolderKanban,
  Calendar: CalendarIcon,
  Projects: FolderKanban,
  Tasks: ListChecks,
  Members: Users,
  "Group chat": MessagesSquare,
  "Audit log": ShieldCheck,
  Usage: Gauge,
  Billing: CreditCard,
  Settings,
};

const states = { Todo: "To do", Active: "In progress", Done: "Completed" };
const priorities = {
  Low: "Low",
  Medium: "Medium",
  High: "High",
  Urgent: "Urgent",
};
const priorityColors = {
  Low: "bg-slate-100 text-slate-700",
  Medium: "bg-blue-100 text-blue-700",
  High: "bg-orange-100 text-orange-700",
  Urgent: "bg-red-100 text-red-700",
};

const invite = new URLSearchParams(location.search).get("invite");
import { BrowserRouter, Routes, Route } from "react-router-dom";
const Brand = React.createContext(null);
function Provider() {
  const [brand, set] = useState(null);
  useEffect(() => {
    if (!["Pending", "Provisioning"].includes(brand?.state)) return;
    const timer = setInterval(
      () =>
        api("brand")
          .then((r) => {
            if (r.state !== brand.state) location.reload();
          })
          .catch(() => {}),
      10000,
    );
    return () => clearInterval(timer);
  }, [brand?.state]);
  const [error, fail] = useState("");
  useEffect(() => {
    api("brand")
      .then((b) => {
        const host = window.location.host.split(":")[0];
        if (host !== (b.root ? b.domain : b.slug + "." + b.domain))
          throw Error("Workspace address mismatch");
        if (b.state) {
          document.title = "Application · TenantOS";
          return set(b);
        }
        if (b.root)
          Object.assign(b, {
            primary: "#123d39",
            logo: "ridge",
            name: "TenantOS",
            accent: "#d4ff87",
            headline: "Start a workspace.",
          });
        const css = document.documentElement.style;
        css.setProperty(
          "--face",
          { System: "system-ui", Georgia: "Georgia" }[b.font] ||
            '"Inter Variable"',
        );
        css.setProperty("--primary", b.primary);
        css.setProperty("--accent", b.accent);
        css.setProperty("--logo", 'url("/' + b.logo + '.svg")');
        document.title = b.name + " · TenantOS";
        document.documentElement.dataset.brand = b.logo;
        set(b);
      })
      .catch((e) => fail(e.message));
  }, []);
  if (!brand)
    return <main className="p-10">{error || "Opening workspace…"}</main>;
  if (brand.state)
    return (
      <div className="waiting">
        <strong>TenantOS / {brand.slug}</strong>
        <h1>Application {brand.state.toLowerCase()}</h1>
        <p>
          {brand.state === "Rejected"
            ? "Registration was rejected. Contact the platform administrator."
            : "A Super Admin must approve your company before you can sign in. Save this page to check your status."}
        </p>
        {brand.state !== "Rejected" && (
          <button onClick={() => location.reload()}>Check status</button>
        )}
        <a href={home()}>← Company dashboard</a>
      </div>
    );
  if (brand.root) return <Portal api={api} />;
  return (
    <Brand.Provider value={brand}>
      <Routes>
        <Route path="*" element={<App />} />
        <Route path={brand.root ? "/register" : "/login"} element={<App />} />
      </Routes>
    </Brand.Provider>
  );
}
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
            tabIndex={0}
            role="button"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onTaskClick(task);
              }
            }}
            draggable
            onDragStart={(e) => e.dataTransfer.setData("taskId", task.id)}
            onClick={() => onTaskClick(task)}
          >
            <div className="kanban-card-header">
              <span
                className={`priority-badge ${priorityColors[task.priority]}`}
              >
                {task.priority}
              </span>
            </div>
            <h4>{task.name}</h4>
            {task.description && (
              <p className="text-xs text-slate-500 mt-1">{task.description}</p>
            )}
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
    const dateStr = dateKey(date);
    return tasks.filter((t) => t.due?.slice(0, 10) === dateStr);
  };

  const days = getDaysInMonth(currentDate);
  const monthYear = currentDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="calendar-view">
      <div className="calendar-header">
        <h2>{monthYear}</h2>
        <div className="flex gap-2">
          <button
            className="ghost"
            onClick={() =>
              setCurrentDate(
                new Date(
                  currentDate.getFullYear(),
                  currentDate.getMonth() - 1,
                  1,
                ),
              )
            }
          >
            Previous
          </button>
          <button className="ghost" onClick={() => setCurrentDate(new Date())}>
            Today
          </button>
          <button
            className="ghost"
            onClick={() =>
              setCurrentDate(
                new Date(
                  currentDate.getFullYear(),
                  currentDate.getMonth() + 1,
                  1,
                ),
              )
            }
          >
            Next
          </button>
        </div>
      </div>
      <div className="calendar-grid">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <div key={day} className="calendar-day-header">
            {day}
          </div>
        ))}
        {days.map((date, i) => {
          const tasksForDate = date ? getTasksForDate(date) : [];
          const isToday =
            date && date.toDateString() === new Date().toDateString();

          return (
            <div
              key={i}
              className={`calendar-day ${!date ? "empty" : ""} ${isToday ? "today" : ""}`}
            >
              {date && (
                <>
                  <span className="calendar-date">{date.getDate()}</span>
                  <div className="calendar-tasks">
                    {tasksForDate.map((task) => (
                      <button
                        key={task.id}
                        className={"calendar-task " + task.status}
                        title={states[task.status] + " · " + task.name}
                        onClick={() => onTaskClick(task)}
                      >
                        {task.name}
                      </button>
                    ))}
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

function ProjectMembers({ members, selected = [] }) {
  const eligible = members.filter(
    (m) => m.role === "Member" && !m.user.disabled,
  );
  const [ids, setIds] = useState(() =>
    eligible.map((m) => m.user.id).filter((id) => selected.includes(id)),
  );
  return (
    <fieldset className="projectMembers">
      <legend>Assign project to members</legend>
      <p>
        After you save, selected members can see this project. Each member sees only
        their own tasks.
      </p>
      {eligible.length ? (
        <>
          <button
            type="button"
            className="ghost"
            onClick={() =>
              setIds(
                ids.length === eligible.length
                  ? []
                  : eligible.map((m) => m.user.id),
              )
            }
          >
            {ids.length === eligible.length
              ? "Clear selection"
              : "Select all members"}
          </button>
          <div>
            {eligible.map(({ user: u }) => (
              <label key={u.id}>
                <input
                  type="checkbox"
                  name="memberIds"
                  value={u.id}
                  checked={ids.includes(u.id)}
                  onChange={(e) =>
                    setIds(
                      e.target.checked
                        ? [...ids, u.id]
                        : ids.filter((id) => id !== u.id),
                    )
                  }
                />
                <span>
                  {u.name}
                  <span>{u.email}</span>
                </span>
              </label>
            ))}
          </div>
        </>
      ) : (
        <p>Invite or enable a member under Members first.</p>
      )}
    </fieldset>
  );
}
function App() {
  const [data, setData] = useState();
  const [challenge, ask] = useState(false);
  const [read, mark] = useState(0);
  const version = React.useRef(null);

  const brand = React.useContext(Brand);
  const logo = (
    <div className="identity">
      {brand.logoImage ? (
        <img className="customLogo" src={brand.logoImage} alt="Company logo" />
      ) : (
        <i aria-hidden="true" />
      )}
      {brand.name}
    </div>
  );
  const signup = !!invite;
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
  const [live, setLive] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [chatSignal, tick] = useState(0);
  const [chatNew, flag] = useState(false);
  const account = React.useRef(null);
  const seq = React.useRef(0);
  async function refresh() {
    const id = ++seq.current;
    try {
      const incoming = await api("workspace");
      if (id !== seq.current) return;
      const identity = incoming.me.userId + "/" + incoming.me.role;
      if (
        (account.current && account.current !== identity) ||
        (version.current && version.current !== incoming.brandVersion)
      ) {
        location.reload();
        return;
      }
      account.current = identity;
      version.current = incoming.brandVersion;
      const now = Date.now();
      setData((prev) => ({
        ...incoming,
        base: prev?.base ?? metrics(incoming),
        since: prev?.since ?? now,
      }));
    } catch (e) {
      if (id !== seq.current) return;
      if (e.status !== 401 && e.status !== 403) throw e;
      setData(null);
      setModal(null);
    }
  }
  useEffect(() => {
    if (!data?.me) return;
    const source = new EventSource("/api/events");
    const sync = () =>
      refresh()
        .then(() => setLive(source.readyState === 1))
        .catch(() => setLive(false));
    source.onopen = source.onmessage = sync;
    source.addEventListener("chat", () => {
      tick((i) => i + 1);
      flag(true);
    });
    source.onerror = () => setLive(false);
    const timer = setInterval(sync, 30000);
    window.addEventListener("focus", sync);
    return () => {
      source.close();
      clearInterval(timer);
      window.removeEventListener("focus", sync);
    };
  }, [data?.me.userId]);

  useEffect(() => {
    if (signup) setData(null);
    else refresh().catch((e) => setError(e.message));

    // Load dark mode preference
    const savedDarkMode = localStorage.getItem("darkMode") === "true";
    setDarkMode(savedDarkMode);
    if (savedDarkMode) document.documentElement.classList.add("dark");
  }, []);

  function go(next, id = "") {
    setPage(next);
    setShowNotifications(false);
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
      if (result.challenge) {
        ask(true);
        return;
      }
      if (path === "invites") {
        setModal({
          role: result.role,
          link: location.origin + "/?invite=" + result.token,
        });
        return;
      }
      if (["signup", "login", "logout"].includes(path)) {
        location.replace(path === "signup" ? "/login" : "/");
        return;
      }
      await refresh();
      setModal(null);
      if (path.startsWith("projects") && method !== "DELETE")
        setNotice(
          "Saved " +
            result.name +
            " · " +
            (result.memberIds?.length || 0) +
            " directly assigned",
        );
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
      const fields = new FormData(event.currentTarget);
      const values = Object.fromEntries(fields);
      if (path === "projects" || path.startsWith("projects/"))
        values.memberIds = fields.getAll("memberIds");
      mutate(path, method, values);
    };

  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem("darkMode", newMode);
    document.documentElement.classList.toggle("dark", newMode);
  };

  const handleKanbanDrop = async (taskId, newStatus) => {
    const task = data.tasks.find((t) => t.id === taskId);
    if (task && task.status !== newStatus) {
      await mutate(`tasks/${taskId}`, "PUT", {
        ...task,
        due: task.due?.slice(0, 10),
        status: newStatus,
      });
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
      <AuthFrame logo={logo} headline={brand.headline}>
        <form onSubmit={form(signup ? "signup" : "login")}>
          <h1>{signup ? "Join " + brand.name : "Welcome back"}</h1>
          <p>
            {signup
              ? "Create your employee account."
              : "Sign in to your " + brand.name + " workspace."}
          </p>
          {signup && (
            <>
              <input type="hidden" name="invite" value={invite} />
              <Input name="name" label="Full name" />
            </>
          )}
          <Input
            name="email"
            type="email"
            label="Email"
            placeholder="you@company.com"
            autoComplete="username"
          />
          <Password create={signup} />
          {challenge && <Code />} {warning}
          <button disabled={busy}>
            {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
          </button>
          {signup && <a href="/login">Already registered? Sign in</a>}
        </form>
      </AuthFrame>
    );
  const { me, companies, members, projects, tasks } = data;
  const company = companies.find((c) => c.id === me.tenantId);
  const user = (id) => members.find((m) => m.user.id === id)?.user;
  const manager = me.role !== "Member";
  const owner = me.role === "Owner";
  const chatKey = "last-chat-" + me.userId;
  const hasChat =
    page !== "Group chat" &&
    (chatNew ||
      (data.lastMessage &&
        data.lastMessage.author !== me.userId &&
        data.lastMessage._id > (localStorage.getItem(chatKey) || "")));
  const allowed = (k) =>
    !data.hidden.includes(k) &&
    (manager || !["Members", "Usage", "Audit log"].includes(k)) &&
    (k !== "Billing" || owner) &&
    (k !== "Usage" || !owner);
  const active = allowed(page) ? page : "Dashboard";
  const dash = active === "Dashboard";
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
      t.name.toLowerCase().includes(search.toLowerCase()),
  );

  const projectName = (id) => projects.find((p) => p.id === id)?.name;

  const news = (
    manager
      ? data.events
          .filter((e) => e.actor !== me.userId)
          .map((e) => ({
            label:
              (user(e.actor)?.name || e.actor) +
              " " +
              e.action +
              " " +
              e.subject,
            at: e.created,
          }))
      : [
          ...projects
            .filter((p) => p.direct)
            .map((p) => ({
              label: "Assigned project · " + p.name,
              at: p.updated,
            })),
          ...tasks.map((t) => ({
            label: t.name + " · " + states[t.status],
            at: t.updated,
          })),
        ]
  )
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 10);
  const readKey = "read-" + me.userId;
  const unread = news.filter(
    (n) =>
      Date.parse(n.at) >
      Math.max(read, Number(localStorage.getItem(readKey) || 0)),
  ).length;
  const totalTasks = tasks.length;
  const alerts = tasks
    .filter(
      (t) => t.status !== "Done" && t.due && t.due.slice(0, 10) <= dateKey(),
    )
    .sort((a, b) => a.due.localeCompare(b.due));
  const cards = (
    <Cards
      data={data}
      go={go}
      setStatus={setStatus}
      reset={() =>
        setData((d) => ({ ...d, base: metrics(d), since: Date.now() }))
      }
    />
  );
  // Render different pages
  const renderPage = () => {
    switch (active) {
      case "Billing":
      case "Usage":
        return <Usage data={data} api={api} billing={active === "Billing"} />;
      case "Audit log":
        return <Audit data={data} api={api} />;
      case "Dashboard":
        return (
          <>
            {cards}
            <Overview data={data} go={go} open={open} />
          </>
        );
      case "Analytics":
        return (
          <div className="analytics-page">
            {cards}
            <div className="grid xl:grid-cols-2 gap-5">
              <div className="panel">
                <h2 className="mb-4">Task Distribution by Priority</h2>
                <div className="space-y-3">
                  {Object.keys(priorities).map((priority) => {
                    const count = tasks.filter(
                      (t) => (t.priority || "Medium") === priority,
                    ).length;
                    const percentage =
                      totalTasks > 0 ? (count / totalTasks) * 100 : 0;

                    return (
                      <div key={priority}>
                        <div className="flex justify-between mb-1">
                          <span
                            className={`priority-badge ${priorityColors[priority]}`}
                          >
                            {priority}
                          </span>
                          <span>
                            {count} tasks ({Math.round(percentage)}%)
                          </span>
                        </div>
                        <div className="progress-bar-v2">
                          <div
                            className={`progress-fill ${priority === "Urgent" ? "bg-red-500" : priority === "High" ? "bg-orange-500" : priority === "Medium" ? "bg-blue-500" : "bg-slate-400"}`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="panel">
                <h2 className="mb-4">
                  {manager ? "Team Performance" : "My performance"}
                </h2>
                <div className="space-y-4">
                  {members.map(({ user: u }) => {
                    const userTasks = tasks.filter(
                      (t) => t.assigneeId === u.id,
                    );
                    const userCompleted = userTasks.filter(
                      (t) => t.status === "Done",
                    ).length;
                    const userPercentage =
                      userTasks.length > 0
                        ? Math.round((userCompleted / userTasks.length) * 100)
                        : 0;

                    return (
                      <div key={u.id}>
                        <div className="flex justify-between mb-1">
                          <span className="font-semibold">{u.name}</span>
                          <span className="text-sm">
                            {userCompleted}/{userTasks.length} completed
                          </span>
                        </div>
                        <div className="progress-bar-v2">
                          <div
                            className="progress-fill bg-emerald-500"
                            style={{ width: `${userPercentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            {manager && <Report data={data} today={dateKey()} />}
          </div>
        );

      case "Kanban":
        return (
          <div className="kanban-board">
            {Object.entries(states).map(([statusKey, statusLabel]) => {
              const columnTasks = tasks
                .filter((t) => t.status === statusKey)
                .map((t) => ({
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
        return (
          <CalendarView
            tasks={tasks}
            onTaskClick={(task) => open("task", task)}
          />
        );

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
                  <div className="assignmentInfo">
                    {manager ? (
                      <>
                        <div className="row flex-wrap gap-2">
                          <b>Assigned members</b>
                          <button type="button" className="textlink" onClick={() => open("project", p)}>
                            Assign members
                          </button>
                        </div>
                        <p>
                          {(p.memberIds || [])
                            .map((id) => user(id)?.name)
                            .filter(Boolean)
                            .join(", ") || "No direct assignments"}
                        </p>
                        {items.some((t) => t.assigneeId) && (
                          <p>
                            Task assignees ·{" "}
                            {[
                              ...new Set(
                                items
                                  .map((t) => user(t.assigneeId)?.name)
                                  .filter(Boolean),
                              ),
                            ].join(", ")}
                          </p>
                        )}
                      </>
                    ) : (
                      <b>
                        {p.direct
                          ? "Assigned to you"
                          : "Access through your tasks"}
                      </b>
                    )}
                  </div>
                  <progress value={done} max={items.length || 1} />
                  <p className="text-xs text-slate-500 mt-2">
                    {!manager && !items.length
                      ? "No tasks assigned to you yet"
                      : done +
                        " of " +
                        items.length +
                        (manager
                          ? " tasks complete"
                          : " of your tasks complete")}
                  </p>
                </article>
              );
            })}
            {!projects.length && (
              <div className="empty col-span-full">
                <FolderKanban />
                {manager
                  ? "No projects yet"
                  : "No projects assigned to you yet."}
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
              {allowed("Kanban") && (
                <button className="ghost" onClick={() => go("Kanban")}>
                  <LayoutDashboard />
                  Kanban View
                </button>
              )}
            </div>

            <div className="panel">
              <div className="row mb-4">
                <h2>Tasks ({visible.length})</h2>
              </div>
              {visible.map((t) => (
                <button
                  className="task-v2"
                  key={t.id}
                  onClick={() => open("task", t)}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`priority-badge-sm ${priorityColors[t.priority || "Medium"]}`}
                      >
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
                    : manager
                      ? "No tasks yet. Create your first task!"
                      : "No tasks assigned yet."}
                </div>
              )}
            </div>
          </>
        );

      case "Members":
        return (
          <div className="panel">
            <h2 className="mb-4">Team Members ({members.length})</h2>
            {filter && (
              <button className="ghost" onClick={() => setFilter("")}>
                Show everyone
              </button>
            )}
            {members
              .filter((m) => !filter || m.user.id === filter)
              .map(({ user: u, role }) => (
                <div key={u.id} className="row py-4 border-b last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="avatar">{u.name[0].toUpperCase()}</div>
                    <div>
                      <strong>{u.name}</strong>
                      <p className="text-xs">{u.email}</p>
                    </div>
                  </div>
                  {(role === "Member" || (owner && role === "Admin")) && (
                    <button
                      disabled={busy}
                      className="ghost"
                      onClick={() =>
                        mutate("members/" + u.id, "PATCH", {
                          disabled: !u.disabled,
                        })
                      }
                    >
                      {u.disabled ? "Enable" : "Disable"}
                    </button>
                  )}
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

      case "Group chat":
        return (
          <Chat
            key={me.userId}
            api={api}
            me={me}
            live={live}
            signal={chatSignal}
            latest={data.lastMessage?._id}
            seen={(id) => {
              flag(false);
              if (id) localStorage.setItem(chatKey, id);
            }}
          />
        );
      case "Settings":
        return (
          <div className="max-w-2xl">
            <Security api={api} />
            {owner && <Branding brand={brand} api={api} />}
            <div className="panel">
              <h2 className="mb-4">Preferences</h2>
              <div className="flex items-center justify-between py-3 border-b">
                <strong>{darkMode ? "Dark mode" : "Light mode"}</strong>
                <button
                  aria-label="Toggle theme"
                  className="ghost"
                  onClick={toggleDarkMode}
                >
                  {darkMode ? <Sun /> : <Moon />}
                </button>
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
        <small className="address">
          {company.name} · {me.role}
        </small>

        <nav>
          {Object.entries(pages)
            .filter(([key]) => allowed(key))
            .map(([key, Icon]) => (
              <button
                key={key}
                className={active === key ? "selected" : ""}
                onClick={() => go(key)}
              >
                <Icon />
                {key}
                {key === "Group chat" && hasChat && (
                  <span className="newChat">New</span>
                )}
              </button>
            ))}
        </nav>
        <footer>
          <a
            className="block mb-5 text-sm"
            href={
              location.protocol +
              "//" +
              location.host.slice(location.host.indexOf(".") + 1)
            }
          >
            ← Company dashboard
          </a>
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
            <h1 className="text-xl font-bold">{active}</h1>
            <span className={live ? "signal online" : "signal"}>
              {live ? "Live" : "Syncing"}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Finder data={data} open={open} go={go} />{" "}
            <button
              aria-label="Toggle theme"
              className="ghost"
              onClick={toggleDarkMode}
            >
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button
              aria-label="Notifications"
              className="ghost relative"
              onClick={() => setShowNotifications(!showNotifications)}
            >
              <Bell size={20} />
              {alerts.length + unread > 0 && (
                <span className="notification-badge">
                  {alerts.length + unread}
                </span>
              )}
            </button>
            {showNotifications && (
              <div className="panel alerts">
                <div className="row">
                  <h2>Notifications</h2>
                  <button
                    className="ghost"
                    aria-label="Close deadlines"
                    onClick={() => setShowNotifications(false)}
                  >
                    <X />
                  </button>
                </div>
                <h3>Recent updates</h3>
                {unread > 0 && (
                  <button
                    className="ghost"
                    onClick={() => {
                      const time = Date.now();
                      mark(time);
                      localStorage.setItem(readKey, time.toString());
                    }}
                  >
                    Mark as read
                  </button>
                )}
                {news.map((n, i) => (
                  <div className="entry" key={i}>
                    {n.label}
                    <time>{new Date(n.at).toLocaleString()}</time>
                  </div>
                ))}
                <h3>Due today or overdue</h3>
                {!alerts.length && <p>No deadlines need attention.</p>}
                {alerts.map((t) => (
                  <button
                    className="workline"
                    key={t.id}
                    onClick={() => {
                      setShowNotifications(false);
                      open("task", t);
                    }}
                  >
                    {t.name}
                    <time>{t.due.slice(0, 10)}</time>
                  </button>
                ))}
              </div>
            )}
            <div className="avatar">{current.name[0].toUpperCase()}</div>
          </div>
        </header>

        <section className="content">
          <div className="row mb-5 welcome">
            <div>
              <h1>{dash ? me.role + " dashboard" : active}</h1>
              <p>
                {dash
                  ? new Date().toLocaleDateString("en-GB", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })
                  : company.name}
              </p>
            </div>
            {(dash || page === "Projects") && manager && add("project")}
            {(page === "Tasks" || active === "Kanban" || dash) &&
              manager &&
              projects.length > 0 &&
              add("task")}
            {active === "Members" && owner && (
              <button
                onClick={() => mutate("invites", "POST", { role: "Admin" })}
                disabled={busy}
              >
                Invite admin
              </button>
            )}
            {active === "Members" && manager && (
              <button disabled={busy} onClick={() => mutate("invites", "POST")}>
                <Link2 />
                Invite member
              </button>
            )}
          </div>

          {!modal && warning}
          {notice && (
            <p
              role="status"
              className="bg-green-50 text-green-700 p-3 rounded-lg mb-4"
            >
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
                  ? "Invite " + modal.role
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

            {!manager && modal.kind === "task" ? (
              <form onSubmit={form(path, "PUT")}>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <label>
                  Status
                  <select name="status" defaultValue={item.status}>
                    {Object.entries(states).map(([v, n]) => (
                      <option key={v} value={v}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                {warning}
                <button disabled={busy}>Save changes</button>
              </form>
            ) : modal.link ? (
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
                  <>
                    <label>
                      Description
                      <textarea
                        name="description"
                        maxLength={1000}
                        defaultValue={item.description}
                        rows={4}
                      />
                    </label>
                    <ProjectMembers
                      members={members}
                      selected={item.memberIds}
                    />
                  </>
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
                          <option
                            key={u.id}
                            value={u.id}
                            disabled={u.disabled && item.assigneeId !== u.id}
                          >
                            {u.name} · {u.email}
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

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <Provider />
  </BrowserRouter>,
);



