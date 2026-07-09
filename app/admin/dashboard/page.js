"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { 
  Building2, Users, Shield, HardHat, Loader2, Plus, 
  CheckCircle2, XCircle, AlertCircle, FileSpreadsheet, RefreshCw
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import ModuleTable from "@/components/ModuleTable";
import BOQAdminView from "@/components/BOQAdminView";
import FinanceView from "@/components/FinanceView";
import ReportsView from "@/components/ReportsView";

export default function AdminDashboard() {
  const router = useRouter();
  
  // Auth state
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Navigation & Module states
  const [activeModule, setActiveModule] = useState("overview");
  const [records, setRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [projects, setProjects] = useState([]); // Cache for project names
  
  // System users state (Overview only)
  const [usersList, setUsersList] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Form states for creating a new user (Overview only)
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("sub-admin");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [submittingUser, setSubmittingUser] = useState(false);

  // 1. Verify Authentication
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) throw new Error("Unauthorized");
        const data = await res.json();
        setUser(data.user);
      } catch (err) {
        router.push("/login?role=admin");
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, [router]);

  // 2. Fetch Projects (for project name lookup)
  const fetchProjects = async () => {
    try {
      const res = await fetch("/api/modules/projects");
      if (res.ok) {
        const data = await res.json();
        setProjects(data.records || []);
      }
    } catch (err) {
      console.error("Failed to fetch projects list:", err);
    }
  };

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchProjects();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // 3. Fetch users list (for Overview)
  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const data = await res.json();
        setUsersList(data.users || []);
      }
    } catch (err) {
      console.error("Error fetching users:", err);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (user && activeModule === "overview") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchUsers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, activeModule]);

  // 4. Fetch module records (when activeModule changes)
  const fetchModuleRecords = async () => {
    if (activeModule === "overview") return;
    setLoadingRecords(true);
    try {
      const res = await fetch(`/api/modules/${activeModule}`);
      if (res.ok) {
        const data = await res.json();
        setRecords(data.records || []);
      }
    } catch (err) {
      console.error(`Error fetching ${activeModule}:`, err);
    } finally {
      setLoadingRecords(false);
    }
  };

  useEffect(() => {
    if (user && activeModule !== "overview") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchModuleRecords();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, activeModule]);

  // 5. Admin Actions: Approve/Reject record
  const handleReviewAction = async (recordId, newStatus, comment) => {
    try {
      const res = await fetch(`/api/modules/${activeModule}?id=${recordId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, admin_comment: comment }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Review submission failed.");
      }
      
      // Update local state
      setRecords(prev => prev.map(rec => rec.id === recordId ? { ...rec, status: newStatus, admin_comment: comment } : rec));
      fetchProjects(); // Refresh projects list cache just in case projects was approved
    } catch (err) {
      alert(err.message);
    }
  };

  // 6. Admin Actions: Delete record
  const handleDeleteRecord = async (recordId) => {
    if (!confirm("Are you sure you want to delete this record permanently?")) return;
    try {
      const res = await fetch(`/api/modules/${activeModule}?id=${recordId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Delete failed.");
      }
      
      // Update local state
      setRecords(prev => prev.filter(rec => rec.id !== recordId));
    } catch (err) {
      alert(err.message);
    }
  };

  // 7. Create New User
  const handleCreateUser = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");
    setSubmittingUser(true);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to create user.");

      setFormSuccess(data.message || "User created successfully!");
      setName("");
      setEmail("");
      setPassword("");
      setRole("sub-admin");
      fetchUsers(); // Refresh list
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmittingUser(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-slate-500 text-sm mt-2">Loading Admin Console...</p>
      </div>
    );
  }

  // Translate project UUIDs to Project names
  const resolvedRecords = records.map(rec => {
    if (activeModule === "projects") return rec;
    const proj = projects.find(p => p.id === rec.project_id);
    return {
      ...rec,
      project_id: proj ? proj.name : "—"
    };
  });

  // Calculate statistics for active module
  const totalCount = records.length;
  const pendingCount = records.filter(r => r.status === "pending").length;
  const approvedCount = records.filter(r => r.status === "approved").length;
  const rejectedCount = records.filter(r => r.status === "rejected").length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar user={user} roleLabel="Admin Portal" roleColor="admin" />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar activeModule={activeModule} setActiveModule={setActiveModule} role="admin" />

        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeModule === "overview" ? (
            /* OVERVIEW MODULE PANEL */
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-slate-900">System Control Overview</h1>
                <p className="text-slate-500 text-sm">Register staff, manage user access, and oversee system metrics.</p>
              </div>

              {/* User Roles summary cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 hover:shadow-md transition-all">
                  <div className="p-3 bg-primary-light text-primary-dark rounded-xl">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Clients</p>
                    <h3 className="text-2xl font-black text-slate-900 mt-0.5">
                      {usersList.filter(u => u.role === "client").length}
                    </h3>
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 hover:shadow-md transition-all">
                  <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                    <HardHat className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Sub-Admins</p>
                    <h3 className="text-2xl font-black text-slate-900 mt-0.5">
                      {usersList.filter(u => u.role === "sub-admin").length}
                    </h3>
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 hover:shadow-md transition-all">
                  <div className="p-3 bg-red-50 text-red-500 rounded-xl">
                    <Shield className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Administrators</p>
                    <h3 className="text-2xl font-black text-slate-900 mt-0.5">
                      {usersList.filter(u => u.role === "admin").length}
                    </h3>
                  </div>
                </div>
              </div>

              <div className="grid lg:grid-cols-3 gap-6">
                {/* Form to create users */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-fit space-y-4 lg:col-span-1">
                  <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                    <Plus className="w-4 h-4 text-primary" /> Create User Profile
                  </h2>

                  {formError && (
                    <div className="p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-xs font-semibold rounded">
                      {formError}
                    </div>
                  )}
                  {formSuccess && (
                    <div className="p-3 bg-green-50 border-l-4 border-green-500 text-green-700 text-xs font-semibold rounded">
                      {formSuccess}
                    </div>
                  )}

                  <form onSubmit={handleCreateUser} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                        placeholder="E.g. Miguel Ramirez"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Email Address</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                        placeholder="miguel@hashihive.com"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Temporary Password</label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                        placeholder="••••••••"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">System Role</label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                      >
                        <option value="sub-admin">Sub-Admin (Data Entry / PM)</option>
                        <option value="admin">Admin (Full Reviewer)</option>
                        <option value="client">Client (Viewer & Downloader)</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={submittingUser}
                      className="w-full py-2.5 px-4 rounded-xl text-slate-950 font-bold bg-primary hover:bg-primary-dark transition-all disabled:bg-slate-100 disabled:text-slate-400 flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      {submittingUser ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        "Create User Account"
                      )}
                    </button>
                  </form>
                </div>

                {/* Users List */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 lg:col-span-2 space-y-4">
                  <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex justify-between items-center">
                    <span>Registered System Profiles</span>
                    <button 
                      onClick={fetchUsers}
                      disabled={loadingUsers}
                      className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 transition cursor-pointer"
                      title="Reload Users"
                    >
                      <RefreshCw className={`w-4 h-4 ${loadingUsers ? 'animate-spin' : ''}`} />
                    </button>
                  </h2>

                  {loadingUsers ? (
                    <div className="flex flex-col items-center justify-center py-16">
                      <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-400 text-xs font-bold uppercase">
                            <th className="py-2.5 px-3">Name</th>
                            <th className="py-2.5 px-3">Email</th>
                            <th className="py-2.5 px-3">Role</th>
                            <th className="py-2.5 px-3">Registered</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {usersList.map((u) => (
                            <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="py-2.5 px-3 font-bold text-slate-800">{u.name}</td>
                              <td className="py-2.5 px-3 text-slate-500">{u.email}</td>
                              <td className="py-2.5 px-3">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  u.role === "admin" 
                                    ? "bg-red-50 text-red-600 border border-red-100" 
                                    : u.role === "sub-admin"
                                    ? "bg-purple-50 text-purple-600 border border-purple-100"
                                    : "bg-primary-light text-primary-dark border border-primary/20"
                                }`}>
                                  {u.role}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-400 text-xs">
                                {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : activeModule === "boq" ? (
            /* BOQ ADMIN MODULE — custom upload/assign/review view */
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-slate-900">BOQ Management</h1>
                <p className="text-slate-500 text-sm">Upload BOQ baselines, assign project managers, and review submitted progress updates.</p>
              </div>
              <BOQAdminView
                projects={projects}
                user={user}
                refreshCache={fetchProjects}
              />
            </div>
          ) : activeModule === "finance" ? (
            /* FINANCE MODULE — aggregated financial dashboard */
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-slate-900">Finance Dashboard</h1>
                <p className="text-slate-500 text-sm">Review project budget utilisation, expenses, and client payment statuses.</p>
              </div>
              <FinanceView projects={projects} role="admin" />
            </div>
          ) : activeModule === "reports" ? (
            /* REPORTS MODULE — dynamic report builder */
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-slate-900">Reports Center</h1>
                <p className="text-slate-500 text-sm">Compile operational summaries, analyse metrics, and export data in PDF/CSV.</p>
              </div>
              <ReportsView projects={projects} />
            </div>
          ) : (
            /* MODULE ACTIVE PANEL (Projects, Tasks, measurements, etc.) */
            <div className="space-y-6">
              {/* Module Header */}
              <div className="flex justify-between items-center">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 capitalize">{activeModule} Management</h1>
                  <p className="text-slate-500 text-sm">Review, approve, reject, or comment on entries filed by sub-admins.</p>
                </div>
                <button
                  onClick={fetchModuleRecords}
                  disabled={loadingRecords}
                  className="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-800 shadow-sm transition cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingRecords ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              {/* Module Summary KPI Stats Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-3">
                  <div className="p-2 bg-blue-50 text-blue-500 rounded-lg">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Submissions</p>
                    <h4 className="text-lg font-black text-slate-800">{totalCount}</h4>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-3">
                  <div className="p-2 bg-amber-50 text-amber-500 rounded-lg">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Pending Action</p>
                    <h4 className="text-lg font-black text-slate-800">{pendingCount}</h4>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-3">
                  <div className="p-2 bg-green-50 text-green-500 rounded-lg">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Approved</p>
                    <h4 className="text-lg font-black text-slate-800">{approvedCount}</h4>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-3">
                  <div className="p-2 bg-red-50 text-red-500 rounded-lg">
                    <XCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Rejected</p>
                    <h4 className="text-lg font-black text-slate-800">{rejectedCount}</h4>
                  </div>
                </div>
              </div>

              {/* Data Table */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                <ModuleTable
                  module={activeModule}
                  records={resolvedRecords}
                  loading={loadingRecords}
                  role="admin"
                  onDelete={handleDeleteRecord}
                  onAction={handleReviewAction}
                  statusFilter={statusFilter}
                  setStatusFilter={setStatusFilter}
                />
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
