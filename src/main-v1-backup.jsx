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
} from "lucide-react";
import "./style.css";
const pages = {
  Dashboard: LayoutDashboard,
  Projects: FolderKanban,
  Tasks: ListChecks,
  Members: Users,
  Settings,
};
const states = { Todo: "To do", Active: "In progress", Done: "Completed" };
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
function App() {
  const [data, setData] = useState(),
    [signup, setSignup] = useState(true),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [page, setPage] = useState("Dashboard"),
    [modal, setModal] = useState(null),
    [menu, setMenu] = useState(false);
  const [filter, setFilter] = useState(""),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState(""),
    [notice, setNotice] = useState("");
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
  const company = companies.find((c) => c.id === me.tenantId),
    user = (id) => members.find((m) => m.user.id === id)?.user;
  const manager = me.role !== "Member",
    owner = me.role === "Owner",
    dash = page === "Dashboard";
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
  const taskList = (
    <div className="panel">
      <div className="row">
        <h2>{dash ? "Recent tasks" : "Tasks (" + visible.length + ")"}</h2>
        {dash && (
          <button className="textlink" onClick={() => go("Tasks")}>
            View all <ArrowRight />
          </button>
        )}
      </div>
      {(dash ? tasks.slice(0, 6) : visible).map((t) => (
        <button className="task" key={t.id} onClick={() => open("task", t)}>
          <div>
            <strong>{t.name}</strong>
            <p>{projectName(t.projectId)}</p>
          </div>
          <span>{user(t.assigneeId)?.name || "Unassigned"}</span>
          <span>{t.due?.slice(0, 10) || "No due date"}</span>
          <small className={t.status}>{states[t.status]}</small>
        </button>
      ))}
      {!(dash ? tasks : visible).length && (
        <div className="empty">
          <ListChecks />
          {tasks.length
            ? "No tasks match these filters."
            : projects.length
              ? "Create a task to get started."
              : manager
                ? "Create your first project to start adding tasks."
                : "Ask an admin to create your first project."}
        </div>
      )}
    </div>
  );
  const projectsList = (
    <div
      className={dash ? "panel" : "grid md:grid-cols-2 xl:grid-cols-3 gap-4"}
    >
      {dash && (
        <div className="row">
          <h2>Project progress</h2>
          <button
            aria-label="View projects"
            className="ghost"
            onClick={() => go("Projects")}
          >
            <ArrowRight />
          </button>
        </div>
      )}
      {(dash ? projects.slice(0, 5) : projects).map((p) => {
        const items = tasks.filter((t) => t.projectId === p.id),
          done = items.filter((t) => t.status === "Done").length;
        return (
          <article className={dash ? "py-4" : "panel"} key={p.id}>
            <div className="row">
              <button
                className="textlink text-left"
                onClick={() => go("Tasks", p.id)}
              >
                <FolderKanban />
                {p.name}
              </button>
              {!dash && manager && (
                <button
                  aria-label="Edit project"
                  className="ghost"
                  onClick={() => open("project", p)}
                >
                  <Pencil />
                </button>
              )}
            </div>
            {!dash && <p className="my-4">{p.description}</p>}
            <progress value={done} max={items.length || 1} />
            <p>
              {done} of {items.length} tasks complete
            </p>
          </article>
        );
      })}
      {!projects.length && (
        <div className="empty">
          <FolderKanban />
          No projects yet
        </div>
      )}
    </div>
  );
  const item = modal?.item,
    project = modal?.kind === "project",
    path = modal?.kind + "s" + (item?.id ? "/" + item.id : "");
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
            {page}
          </div>
          <div className="avatar">{current.name[0].toUpperCase()}</div>
        </header>
        <section className="content">
          <div className="row mb-7">
            <div>
              <h1>{dash ? "Hello, " + current.name.split(" ")[0] : page}</h1>
              <p>
                {dash
                  ? "Here’s what’s happening at " + company.name + "."
                  : company.name}
              </p>
            </div>
            {(dash || page === "Projects") && manager && add("project")}
            {(page === "Tasks" || dash) && projects.length > 0 && add("task")}
            {page === "Members" && manager && (
              <button disabled={busy} onClick={() => mutate("invites", "POST")}>
                <Link2 />
                Invite member
              </button>
            )}
          </div>
          {!modal && warning}
          {notice && <p role="status">{notice}</p>}
          {dash && (
            <>
              <div className="stats">
                {[
                  ["Projects", projects.length, FolderKanban],
                  [
                    "In progress",
                    tasks.filter((t) => t.status === "Active").length,
                    Clock,
                  ],
                  [
                    "Completed",
                    tasks.filter((t) => t.status === "Done").length,
                    CheckCircle2,
                  ],
                  ["Members", members.length, Users],
                ].map(([label, count, Icon], i) => (
                  <button
                    key={label}
                    onClick={() => {
                      go(i === 0 ? "Projects" : i === 3 ? "Members" : "Tasks");
                      if (i === 1 || i === 2)
                        setStatus(i === 1 ? "Active" : "Done");
                    }}
                  >
                    <Icon />
                    <div>
                      {label}
                      <b>{count}</b>
                    </div>
                  </button>
                ))}
              </div>
              <div className="grid xl:grid-cols-[2fr_1fr] gap-5 items-start">
                {taskList}
                {projectsList}
              </div>
            </>
          )}
          {page === "Projects" && projectsList}
          {page === "Tasks" && (
            <>
              <div className="grid sm:grid-cols-3 gap-3 mb-5">
                <input
                  placeholder="Search tasks"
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
              </div>
              {taskList}
            </>
          )}
          {page === "Members" && (
            <div className="panel">
              {members.map(({ user: u, role }) => (
                <div key={u.id} className="row py-4 border-b last:border-0">
                  <div>
                    <strong>{u.name}</strong>
                    <p>{u.email}</p>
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
          )}
          {page === "Settings" && (
            <form
              className="panel max-w-lg"
              onSubmit={form("company", "PATCH")}
            >
              <h2>Company settings</h2>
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
          )}
        </section>
      </main>
      {modal && (
        <div className="overlay">
          <div className="panel" role="dialog" aria-modal="true">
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
                  {modal.copied ? "Copied" : "Copy link"}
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
                      Assignee
                      <select
                        name="assigneeId"
                        defaultValue={item.assigneeId || ""}
                      >
                        <option value="">Unassigned</option>
                        {members.map(({ user: u }) => (
                          <option key={u.id} value={u.id}>
                            {u.name} ({u.email})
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
