"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { 
  Building2, Users, HardHat, Loader2, Plus, 
  CheckCircle2, AlertCircle, XCircle, RefreshCw, Send, FileText
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import ModuleTable from "@/components/ModuleTable";
import ModuleForm from "@/components/ModuleForm";
import BOQSubAdminView from "@/components/BOQSubAdminView";
import ReportsView from "@/components/ReportsView";

export default function SubAdminDashboard() {
  const router = useRouter();

  // Auth state
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Navigation & Module states
  const [activeModule, setActiveModule] = useState("overview");
  const [records, setRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [projects, setProjects] = useState([]); // Cache for projects list

  // Modal Form states
  const [showForm, setShowForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);

  // Overview states (Site log form)
  const [siteName, setSiteName] = useState("");
  const [logType, setLogType] = useState("Progress");
  const [logNotes, setLogNotes] = useState("");
  const [submittingLog, setSubmittingLog] = useState(false);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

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

  // 2. Fetch Projects list (for cache & forms selector)
  const fetchProjects = async () => {
    try {
      const res = await fetch("/api/modules/projects");
      if (res.ok) {
        const data = await res.json();
        setProjects(data.records || []);
      }
    } catch (err) {
      console.error("Failed to fetch projects:", err);
    }
  };

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchProjects();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // 3. Fetch module records (when activeModule changes)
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

  // 4. Fetch recent reports/logs for Overview
  const fetchRecentLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await fetch("/api/modules/reports");
      if (res.ok) {
        const data = await res.json();
        // Show only the logs created by this sub-admin
        setRecentLogs(data.records || []);
      }
    } catch (err) {
      console.error("Error fetching recent reports:", err);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    if (user && activeModule === "overview") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchRecentLogs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, activeModule]);

  // 5. Submit Daily Log (Overview only, saves to "reports" module)
  const handleAddDailyLog = async (e) => {
    e.preventDefault();
    if (!logNotes.trim() || !siteName) return;
    setSubmittingLog(true);

    try {
      const res = await fetch("/api/modules/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: siteName, // project_id linked
          title: `Daily site log update`,
          report_type: logType,
          content: logNotes,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to submit log.");
      }

      setLogNotes("");
      setSiteName("");
      setLogType("Progress");
      fetchRecentLogs(); // Refresh list
      alert("Site log submitted for admin review!");
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmittingLog(false);
    }
  };

  // 6. Delete pending record
  const handleDeleteRecord = async (recordId) => {
    if (!confirm("Are you sure you want to delete this pending record?")) return;
    try {
      const res = await fetch(`/api/modules/${activeModule}?id=${recordId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Delete failed.");
      }
      setRecords(prev => prev.filter(rec => rec.id !== recordId));
    } catch (err) {
      alert(err.message);
    }
  };

  // 7. Handlers for Form actions
  const handleOpenNew = () => {
    setEditingRecord(null);
    setShowForm(true);
  };

  const handleOpenEdit = (record) => {
    setEditingRecord(record);
    setShowForm(true);
  };

  const handleRecordSaved = (savedRecord) => {
    fetchModuleRecords(); // Reload records to reflect changes and status reset to pending
    fetchProjects(); // Reload projects cache if project was created/edited
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-slate-500 text-sm mt-2">Loading Staff Dashboard...</p>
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

  // Calculate stats for current active module
  const totalCount = records.length;
  const pendingCount = records.filter(r => r.status === "pending").length;
  const approvedCount = records.filter(r => r.status === "approved").length;
  const rejectedCount = records.filter(r => r.status === "rejected").length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar user={user} roleLabel="Staff Dashboard" roleColor="subadmin" />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar activeModule={activeModule} setActiveModule={setActiveModule} role="sub-admin" />

        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeModule === "overview" ? (
            /* OVERVIEW MODULE PANEL */
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-slate-900">Welcome, {user?.name}!</h1>
                <p className="text-slate-500 text-sm">Submit daily reports, enter project data, and coordinate with administrators.</p>
              </div>

              {/* Stats Summary cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 hover:shadow-md transition-all">
                  <div className="p-3 bg-green-50 text-green-600 rounded-xl">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Active Projects</p>
                    <h3 className="text-2xl font-black text-slate-900 mt-0.5">{projects.length} Sites</h3>
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 hover:shadow-md transition-all">
                  <div className="p-3 bg-primary-light text-primary-dark rounded-xl">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Reports Filed</p>
                    <h3 className="text-2xl font-black text-slate-900 mt-0.5">{recentLogs.length} Submitted</h3>
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 hover:shadow-md transition-all">
                  <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                    <HardHat className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">System Role</p>
                    <h3 className="text-lg font-black text-slate-900 mt-0.5 capitalize">{user?.role}</h3>
                  </div>
                </div>
              </div>

              <div className="grid lg:grid-cols-3 gap-6">
                {/* Form to submit daily report */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-fit space-y-4 lg:col-span-1">
                  <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                    <Send className="w-4 h-4 text-primary" /> Publish Daily Log Report
                  </h2>

                  <form onSubmit={handleAddDailyLog} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Select Active Project</label>
                      <select
                        required
                        value={siteName}
                        onChange={(e) => setSiteName(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                      >
                        <option value="">— Select Project —</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Report Category</label>
                      <select
                        value={logType}
                        onChange={(e) => setLogType(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                      >
                        <option value="Progress">Progress Report</option>
                        <option value="Financial">Financial Log</option>
                        <option value="Safety">Safety Assessment</option>
                        <option value="Quality">Quality Control</option>
                        <option value="Weekly">Weekly Summary</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Log / Report Description</label>
                      <textarea
                        rows="4"
                        required
                        value={logNotes}
                        onChange={(e) => setLogNotes(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-none"
                        placeholder="Detail site operations, workforce counts, shipments received, or inspections done..."
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingLog}
                      className="w-full py-2.5 px-4 rounded-xl text-slate-950 font-bold bg-primary hover:bg-primary-dark transition-all disabled:bg-slate-100 disabled:text-slate-400 flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      {submittingLog ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        "Submit Log for Review"
                      )}
                    </button>
                  </form>
                </div>

                {/* Sub-admin's reports filed */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 lg:col-span-2 space-y-4">
                  <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex justify-between items-center">
                    <span>Recent Site Log Submissions</span>
                    <button 
                      onClick={fetchRecentLogs}
                      disabled={loadingLogs}
                      className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 transition cursor-pointer"
                    >
                      <RefreshCw className={`w-4 h-4 ${loadingLogs ? 'animate-spin' : ''}`} />
                    </button>
                  </h2>

                  {loadingLogs ? (
                    <div className="flex flex-col items-center justify-center py-16">
                      <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                  ) : (
                    <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
                      {recentLogs.map((log) => {
                        const project = projects.find(p => p.id === log.project_id);
                        return (
                          <div 
                            key={log.id} 
                            className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-2 hover:border-primary/40 transition-all"
                          >
                            <div className="flex items-center justify-between">
                              <h4 className="font-bold text-slate-800 text-sm">
                                {project ? project.name : "Unlinked Site"}
                              </h4>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] text-slate-400 font-semibold">
                                  {new Date(log.created_at).toLocaleDateString()}
                                </span>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  log.status === "approved" 
                                    ? "bg-green-100 text-green-700" 
                                    : log.status === "rejected"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-amber-100 text-amber-700"
                                }`}>
                                  {log.status}
                                </span>
                              </div>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed font-medium">{log.content}</p>
                            {log.admin_comment && (
                              <div className="pt-1.5 border-t border-slate-200/60 mt-1 text-[10px] text-slate-500 italic">
                                Admin Comment: &quot;{log.admin_comment}&quot;
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {recentLogs.length === 0 && (
                        <p className="py-8 text-center text-slate-400 text-xs font-semibold">
                          No reports submitted yet. Use the form to submit one.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : activeModule === "boq" ? (
            /* BOQ SUB-ADMIN MODULE — Excel-like progress entry */
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-slate-900">BOQ Progress Entry</h1>
                <p className="text-slate-500 text-sm">Update completed quantities, add worked details, and submit for admin review.</p>
              </div>
              <BOQSubAdminView user={user} />
            </div>
          ) : activeModule === "reports" ? (
            /* REPORTS MODULE — dynamic report builder */
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-slate-900">Reports Center</h1>
                <p className="text-slate-500 text-sm">Compile operational summaries and export data in PDF/CSV.</p>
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
                  <p className="text-slate-500 text-sm">Submit new records for admin approval, edit corrections, or track status.</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={fetchModuleRecords}
                    disabled={loadingRecords}
                    className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 hover:text-slate-800 shadow-sm transition cursor-pointer"
                    title="Refresh Data"
                  >
                    <RefreshCw className={`w-4 h-4 ${loadingRecords ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    onClick={handleOpenNew}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-primary hover:bg-primary-dark text-slate-950 rounded-xl text-sm font-bold shadow-md hover:shadow-lg transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>New Record</span>
                  </button>
                </div>
              </div>

              {/* Module KPI Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-3">
                  <div className="p-2 bg-blue-50 text-blue-500 rounded-lg">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Records</p>
                    <h4 className="text-lg font-black text-slate-800">{totalCount}</h4>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-3">
                  <div className="p-2 bg-amber-50 text-amber-500 rounded-lg">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Pending Approval</p>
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
                  role="sub-admin"
                  onEdit={handleOpenEdit}
                  onDelete={handleDeleteRecord}
                  statusFilter={statusFilter}
                  setStatusFilter={setStatusFilter}
                />
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Slide-over / Modal Form for Create/Edit */}
      {showForm && (
        <ModuleForm
          module={activeModule}
          initialData={editingRecord}
          projects={projects}
          onClose={() => setShowForm(false)}
          onSaved={handleRecordSaved}
        />
      )}
    </div>
  );
}
