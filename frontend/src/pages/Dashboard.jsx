import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

import {
  LayoutDashboard,
  Building2,
  Users,
  LogOut,
  Plus,
  Menu,
  MapPin,
  ArrowUpRight,
  Wallet,
  TrendingUp,
  IndianRupee,
  UserPlus,
  X,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
  HardHat,
  CalendarCheck,
  Package,
  ClipboardList,
  Flag
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage } from "../services/api";

import Workers from "../components/Workers";
import Attendance from "../components/Attendance";
import Materials from "../components/Materials";
import DailyLogs from "../components/DailyLogs";
import Milestones from "../components/Milestones";
import Reports from "../components/Reports";
import BOQ from "../components/BOQ";
import Team from "../components/Team";

import "../styles/dashboard.css";

const money = value =>
  Number(value).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  });

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const isEngineer = user.role === "engineer";
  const isSupervisor = user.role === "supervisor";

  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState(null);
  const [stats, setStats] = useState(null);
  const [page, setPage] = useState("Overview");
  const [collapsed, setCollapsed] = useState(false);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const project = projects.find(p => p.id === projectId);

  // Load assigned projects

  async function loadProjects() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/projects/");

      setProjects(response.data);

      setProjectId(previous =>
        response.data.some(p => p.id === previous)
          ? previous
          : response.data[0]?.id ?? null
      );
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  // Load financial dashboard

  useEffect(() => {
    setStats(null);
    setStatsLoading(false);

    if (!projectId || isSupervisor || page !== "Overview") {
      return;
    }

    let active = true;

    setStatsLoading(true);
    setError("");

    api.get(`/dashboard/${projectId}`)
      .then(response => {
        if (active) setStats(response.data);
      })
      .catch(error => {
        if (active) setError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setStatsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [projectId, isSupervisor, page, refreshKey]);

  // Project selection

  function openProject(id) {
    setProjectId(id);
    setPage("Overview");
    setSuccess("");
    setError("");
  }

  // Navigation

  function changePage(name) {
    setPage(name);
    setSuccess("");
    setError("");
  }

  // Open popup forms

  function openModal(type, role = "supervisor") {
    setError("");
    setFormError("");
    setSuccess("");
    setModal(type);

    setForm(
      type === "project"
        ? {
            name: "",
            location: "",
            budget: "",
            start_date: "",
            end_date: ""
          }
        : {
            name: "",
            username: "",
            password: "",
            role
          }
    );
  }

  function changeField(event) {
    setForm(previous => ({
      ...previous,
      [event.target.name]: event.target.value
    }));
  }

  // Create project or project member

  async function saveForm(event) {
    event.preventDefault();

    setSaving(true);
    setFormError("");

    try {
      if (modal === "project") {
        const response = await api.post("/projects/", form);

        await loadProjects();

        setProjectId(response.data.project_id);
        setPage("Overview");
        setSuccess("Project created successfully.");
      } else {
        await api.post(
          `/projects/${projectId}/members`,
          form
        );

        setRefreshKey(previous => previous + 1);
        setSuccess(
          `${form.role} account created successfully.`
        );
      }

      setModal(null);
      setForm({});
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  // Refresh workspace

  async function refreshWorkspace() {
    await loadProjects();
    setRefreshKey(previous => previous + 1);
  }

  // Logout

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  // Sidebar navigation

  const navigation = [
    {
      name: "Overview",
      icon: LayoutDashboard
    },
    {
      name: "Projects",
      icon: Building2
    },

    ...(isEngineer
      ? [{ name: "Team", icon: Users }]
      : []),

    {
      name: "Workers",
      icon: HardHat
    },
    {
      name: "Attendance",
      icon: CalendarCheck
    },
    {
      name: "Materials",
      icon: Package
    },
    { name: "Daily Logs", icon: ClipboardList },
    { name: "Milestones", icon: Flag },
    ...(!isSupervisor ? [{ name: "Reports", icon: ClipboardList }, { name: "BOQ", icon: Wallet }] : [])
  ];

  // Dashboard metrics

  const metrics = stats
    ? [
        {
          label: "Project budget",
          value: money(stats.budget),
          icon: Wallet
        },
        {
          label: "Total expenses",
          value: money(stats.total_expenses),
          icon: IndianRupee
        },
        {
          label: "Remaining budget",
          value: money(stats.remaining_budget),
          icon: Wallet
        },
        {
          label: "Actual progress",
          value: `${stats.actual_progress}%`,
          icon: TrendingUp
        }
      ]
    : [];

  return (
    <div
      className={`workspace ${collapsed ? "collapsed" : ""} ${page !== "Overview" ? "workspace-operations" : ""}`}
    >

      {/* SIDEBAR */}

      <aside className="workspace-sidebar">

        <div className="sidebar-brand">

          {!collapsed && (
            <div className="brand">
              nirmaan<span>.</span>
            </div>
          )}

          <button
            className="icon-button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label="Toggle sidebar"
          >
            <Menu size={21} />
          </button>

        </div>

        {!collapsed && (
          <p className="sidebar-label">WORKSPACE</p>
        )}

        <nav className="workspace-nav">

          {navigation.map(({ name, icon: Icon }) => (

            <button
              key={name}
              title={name}
              aria-label={name}
              className={page === name ? "selected" : ""}
              onClick={() => changePage(name)}
            >

              <Icon size={20} />

              {!collapsed && <span>{name}</span>}

            </button>

          ))}

        </nav>

        <div className="sidebar-bottom">

          <button
            className="logout-button"
            onClick={handleLogout}
            aria-label="Sign out"
          >
            <LogOut size={20} />

            {!collapsed && "Sign out"}
          </button>

        </div>

      </aside>

      {/* Mobile navigation for all workspace pages */}
      {(
        <details className="mobile-workspace-menu" key={page}>
          <summary><span>nirmaan<span className="mobile-brand-dot">.</span></span><span className="mobile-menu-label"><Menu size={20} /> Menu</span></summary>
          <nav aria-label="Mobile workspace navigation">
            {navigation.map(({ name, icon: Icon }) => (
              <button key={name} type="button" aria-current={page === name ? "page" : undefined}
                onClick={event => {
                  event.currentTarget.closest("details").open = false;
                  changePage(name);
                  window.scrollTo({ top: 0, behavior: "instant" });
                }}>
                <Icon size={20} /> {name}
              </button>
            ))}
            <button type="button" onClick={handleLogout}><LogOut size={20} /> Sign out</button>
          </nav>
        </details>
      )}

      {/* MAIN WORKSPACE */}

      <main className="workspace-main">

        {/* HEADER */}

        <header className="workspace-header">

          <div>
            <small className="muted">
              Nirmaan / {page}
            </small>

            <h2>{page}</h2>
          </div>

          <div className="profile">

            <div className="profile-text">
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </div>

            <div className="profile-avatar">
              {user.name.charAt(0).toUpperCase()}
            </div>

          </div>

        </header>

        {/* PROJECT SELECTOR */}

        {projects.length > 0 && page !== "Projects" && (
          <div className="workspace-project-selector">

            <div>
              <small className="muted">Active project</small>
              <strong>{project?.name}</strong>
            </div>

            <select
              aria-label="Select active project"
              value={projectId ?? ""}
              onChange={event => {
                setProjectId(Number(event.target.value));
                setSuccess("");
                setError("");
              }}
            >
              {projects.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

          </div>
        )}

        {/* ERROR AND SUCCESS MESSAGES */}

        {error && (
          <div className="workspace-error" role="alert">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {success && (
          <div className="workspace-success" role="status">

            {success}

            <button
              aria-label="Dismiss message"
              onClick={() => setSuccess("")}
            >
              <X size={17} />
            </button>

          </div>
        )}

        {loading ? (
          <LoaderCircle className="spinner" />
        ) : (

          <motion.div
            key={page}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >

            {/* OVERVIEW PAGE */}

            {page === "Overview" && (
              <>

                <section className="welcome-row">

                  <div>

                    <p className="workspace-eyebrow">
                      YOUR CONSTRUCTION WORKSPACE
                    </p>

                    <h1>Welcome, {user.name}.</h1>

                    <p className="muted">
                      Here is what is happening at your site.
                    </p>

                  </div>

                  {isEngineer && (
                    <button
                      className="action-button"
                      onClick={() => openModal("project")}
                    >
                      <Plus size={18} /> New project
                    </button>
                  )}

                </section>

                {project ? (
                  <>

                    {/* PROJECT HERO */}

                    <section className="project-hero">

                      <div>

                        <p className="workspace-eyebrow">
                          CURRENT PROJECT
                        </p>

                        <h2>{project.name}</h2>

                        <p className="location">
                          <MapPin size={17} />
                          {project.location || "Location not set"}
                        </p>

                      </div>

                      <Building2 size={55} strokeWidth={1} />

                    </section>

                    {statsLoading && (
                      <LoaderCircle className="spinner" />
                    )}

                    {/* FINANCIAL METRICS */}

                    {stats && (
                      <>

                        <div className="metric-grid">

                          {metrics.map(
                            ({ label, value, icon: Icon }) => (

                              <article
                                className="metric-card"
                                key={label}
                              >

                                <Icon size={22} />

                                <p>{label}</p>

                                <h2>{value}</h2>

                              </article>

                            )
                          )}

                        </div>

                        {/* PROGRESS ANALYTICS */}

                        <section className="analytics-panel">

                          <div className="section-title">

                            <h3>Construction progress</h3>

                            <span className="status-text">
                              {stats.schedule_status
                                .replaceAll("_", " ")}
                            </span>

                          </div>

                          {[
                            [
                              "Planned progress",
                              stats.planned_progress
                            ],
                            [
                              "Actual progress",
                              stats.actual_progress
                            ],
                            [
                              "Budget spent",
                              stats.spending_percentage
                            ]
                          ].map(([label, value], index) => (

                            <div
                              className="progress-item"
                              key={label}
                            >

                              <div className="progress-label">
                                <span>{label}</span>
                                <strong>{value}%</strong>
                              </div>

                              <div className="progress-track">

                                <motion.div
                                  className={`progress-fill fill-${index}`}
                                  initial={{ width: 0 }}
                                  animate={{
                                    width: `${Math.min(
                                      100,
                                      Math.max(0, Number(value))
                                    )}%`
                                  }}
                                  transition={{ duration: 0.7 }}
                                />

                              </div>

                            </div>

                          ))}

                          <p
                            className="muted"
                            style={{ marginTop: 18 }}
                          >
                            Planning method:{" "}
                            {stats.target_method === "milestone"
                              ? "Engineer-defined milestones"
                              : "Time-based progress"}
                          </p>

                        </section>

                        {/* EXPENSE BREAKDOWN */}

                        <section className="analytics-panel">

                          <h3>Expense breakdown</h3>

                          <div className="expense-row">
                            <span>Labour expenses</span>
                            <strong>
                              {money(stats.labour_cost)}
                            </strong>
                          </div>

                          <div className="expense-row">
                            <span>Material expenses</span>
                            <strong>
                              {money(stats.material_cost)}
                            </strong>
                          </div>

                        </section>

                        {/* PROJECT WARNINGS */}

                        <section className="analytics-panel">

                          <h3>Project alerts</h3>

                          {stats.warnings.length === 0 ? (

                            <p className="muted">
                              No active project warnings.
                            </p>

                          ) : (

                            stats.warnings.map((warning, index) => (

                              <div
                                className="workspace-error"
                                key={index}
                              >
                                <AlertCircle size={18} />
                                {warning}
                              </div>

                            ))

                          )}

                        </section>

                      </>
                    )}

                    {/* SUPERVISOR OVERVIEW */}

                    {isSupervisor && (

                      <section className="analytics-panel">

                        <h3>Assigned project</h3>

                        <div className="expense-row">
                          <span>Start date</span>
                          <strong>{project.start_date}</strong>
                        </div>

                        <div className="expense-row">
                          <span>Target completion</span>
                          <strong>{project.end_date}</strong>
                        </div>

                      </section>

                    )}

                    {/* QUICK ACTIONS */}

                    <section className="quick-section">

                      <h3>Quick actions</h3>

                      <div className="quick-grid">

                        {isEngineer && (
                          <>

                            <button
                              onClick={() =>
                                openModal("member", "supervisor")
                              }
                            >
                              <UserPlus size={23} />
                              Add supervisor
                              <ArrowUpRight size={17} />
                            </button>

                            <button
                              onClick={() =>
                                openModal("member", "owner")
                              }
                            >
                              <Users size={23} />
                              Add owner
                              <ArrowUpRight size={17} />
                            </button>

                          </>
                        )}

                        <button
                          onClick={() => changePage("Workers")}
                        >
                          <HardHat size={23} />

                          {isEngineer
                            ? "Manage workers"
                            : "View workers"}

                          <ArrowUpRight size={17} />
                        </button>

                        <button
                          onClick={() => changePage("Attendance")}
                        >
                          <CalendarCheck size={23} />

                          {user.role === "owner"
                            ? "View attendance"
                            : "Mark attendance"}

                          <ArrowUpRight size={17} />
                        </button>

                      </div>

                    </section>

                  </>
                ) : (

                  <section className="empty-state">

                    <Building2 size={40} />

                    <h3>No projects yet</h3>

                    <p>
                      {isEngineer
                        ? "Create your first construction project."
                        : "Your engineer has not assigned a project yet."}
                    </p>

                  </section>

                )}

              </>
            )}

            {/* PROJECTS PAGE */}

            {page === "Projects" && (
              <>

                <div className="section-title">

                  <h1>Your projects</h1>

                  {isEngineer && (

                    <button
                      className="action-button"
                      onClick={() => openModal("project")}
                    >
                      <Plus size={18} /> New project
                    </button>

                  )}

                </div>

                <div className="project-grid">

                  {projects.map(p => (

                    <motion.button
                      className="project-card"
                      key={p.id}
                      whileHover={{ y: -4 }}
                      onClick={() => openProject(p.id)}
                    >

                      <div className="project-card-art">

                        <Building2
                          size={65}
                          strokeWidth={1}
                        />

                        <ArrowUpRight size={22} />

                      </div>

                      <div className="project-card-body">

                        <h3>{p.name}</h3>

                        <p>{p.location}</p>

                        {!isSupervisor && (
                          <strong>{money(p.budget)}</strong>
                        )}

                        <span>Open project →</span>

                      </div>

                    </motion.button>

                  ))}

                </div>

                {projects.length === 0 && (
                  <p className="muted">
                    No projects available.
                  </p>
                )}

              </>
            )}

            {/* WORKERS PAGE */}

            {page === "Workers" && (

              projectId ? (

                <Workers
                  key={`${projectId}-${refreshKey}`}
                  projectId={projectId}
                  role={user.role}
                />

              ) : (

                <section className="empty-state">
                  <HardHat size={40} />
                  <h3>No project selected</h3>
                  <p>Select or create a project first.</p>
                </section>

              )

            )}

            {/* ATTENDANCE PAGE */}

            {page === "Attendance" && (

              projectId ? (

                <Attendance
                  key={`${projectId}-${refreshKey}`}
                  projectId={projectId}
                  role={user.role}
                />

              ) : (

                <section className="empty-state">
                  <CalendarCheck size={40} />
                  <h3>No project selected</h3>
                  <p>Select or create a project first.</p>
                </section>

              )

            )}

            {/* MATERIALS PAGE */}

            {page === "Materials" && (
              projectId ? (
                <Materials
                  key={`${projectId}-${refreshKey}`}
                  projectId={projectId}
                  role={user.role}
                />
              ) : (
                <section className="empty-state">
                  <Package size={40} />
                  <h3>No project selected</h3>
                  <p>Select or create a project first.</p>
                </section>
              )
            )}

            {page === "Daily Logs" && (
              projectId ? (
                <DailyLogs key={`${projectId}-${refreshKey}`} projectId={projectId} role={user.role} />
              ) : (
                <section className="empty-state">
                  <ClipboardList size={40} />
                  <h3>No project selected</h3>
                  <p>Select or create a project first.</p>
                </section>
              )
            )}

            {page === "Milestones" && (
              projectId ? (
                <Milestones key={`${projectId}-${refreshKey}`} projectId={projectId} role={user.role} />
              ) : (
                <section className="empty-state">
                  <Flag size={40} />
                  <h3>No project selected</h3>
                </section>
              )
            )}

            {page === "Reports" && !isSupervisor && (
              projectId ? (
                <Reports key={`${projectId}-${refreshKey}`} projectId={projectId} role={user.role} />
              ) : (
                <section className="empty-state">
                  <ClipboardList size={40} />
                  <h3>No project selected</h3>
                </section>
              )
            )}

            {page === "BOQ" && !isSupervisor && (
              projectId ? (
                <BOQ key={`${projectId}-${refreshKey}`} projectId={projectId} role={user.role} />
              ) : (
                <section className="empty-state"><Wallet size={40} /><h3>No project selected</h3></section>
              )
            )}

            {/* TEAM PAGE */}
            {page === "Team" && isEngineer && (
              projectId ? (
                <Team
                  key={`${projectId}-${refreshKey}`}
                  projectId={projectId}
                  projectName={project?.name}
                  engineerName={user.name}
                  onCreate={role => openModal("member", role)}
                />
              ) : (
                <section className="empty-state">
                  <Users size={40} />
                  <h3>No project selected</h3>
                  <p>Create a project before adding members.</p>
                </section>
              )
            )}

          </motion.div>

        )}

        {/* REFRESH BUTTON */}

        <button
          className="refresh-button"
          onClick={refreshWorkspace}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh workspace
        </button>

      </main>

      {/* CREATE PROJECT / MEMBER POPUP */}

      {modal && (

        <div className="modal-overlay">

          <motion.section
            className="workspace-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
          >

            <div className="section-title">

              <h2 id="modal-title">
                {modal === "project"
                  ? "Create project"
                  : `Add ${form.role}`}
              </h2>

              <button
                className="icon-button"
                aria-label="Close dialog"
                disabled={saving}
                onClick={() => {
                  setModal(null);
                  setForm({});
                }}
              >
                <X size={22} />
              </button>

            </div>

            <form
              className="workspace-form"
              onSubmit={saveForm}
            >

              <label>

                {modal === "project"
                  ? "Project name"
                  : "Full name"}

                <input
                  name="name"
                  value={form.name}
                  onChange={changeField}
                  maxLength={modal === "project" ? 150 : 100}
                  required
                />

              </label>

              {modal === "project" ? (
                <>

                  <label>

                    Location

                    <input
                      name="location"
                      value={form.location}
                      onChange={changeField}
                      maxLength={200}
                      required
                    />

                  </label>

                  <label>

                    Budget (INR)

                    <input
                      name="budget"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={form.budget}
                      onChange={changeField}
                      required
                    />

                  </label>

                  <label>

                    Start date

                    <input
                      name="start_date"
                      type="date"
                      value={form.start_date}
                      onChange={changeField}
                      required
                    />

                  </label>

                  <label>

                    End date

                    <input
                      name="end_date"
                      type="date"
                      min={form.start_date}
                      value={form.end_date}
                      onChange={changeField}
                      required
                    />

                  </label>

                </>
              ) : (
                <>

                  <label>

                    Username

                    <input
                      name="username"
                      minLength={3}
                      maxLength={100}
                      value={form.username}
                      onChange={changeField}
                      required
                    />

                  </label>

                  <label>

                    Password

                    <input
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={128}
                      value={form.password}
                      onChange={changeField}
                      required
                    />

                  </label>

                  <label>

                    Role

                    <select
                      name="role"
                      value={form.role}
                      onChange={changeField}
                    >

                      <option value="supervisor">
                        Supervisor
                      </option>

                      <option value="owner">
                        Owner
                      </option>

                    </select>

                  </label>

                </>
              )}

              {formError && (

                <div className="workspace-error" role="alert">
                  {formError}
                </div>

              )}

              <button
                className="action-button"
                type="submit"
                disabled={saving}
              >

                {saving ? "Saving..." : "Create"}

              </button>

            </form>

          </motion.section>

        </div>

      )}

    </div>
  );
}