"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { 
  Building2, Calendar, DollarSign, PenTool, CheckCircle, 
  MessageSquare, Send, Loader2, RefreshCw, FileText
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import ModuleTable from "@/components/ModuleTable";
import BOQClientView from "@/components/BOQClientView";
import FinanceView from "@/components/FinanceView";
import ReportsView from "@/components/ReportsView";

export default function ClientDashboard() {
  const router = useRouter();

  // Auth state
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Navigation & Module states
  const [activeModule, setActiveModule] = useState("overview");
  const [records, setRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [projects, setProjects] = useState([]); // Cache for project names

  // Overview Form states
  const [feedback, setFeedback] = useState("");
  const [sentFeedback, setSentFeedback] = useState(false);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  // 1. Verify Authentication
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) throw new Error("Unauthorized");
        const data = await res.json();
        setUser(data.user);
      } catch (err) {
        router.push("/login?role=client");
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

  // 3. Fetch module records (when activeModule changes)
  const fetchModuleRecords = async () => {
    if (activeModule === "overview") return;
    setLoadingRecords(true);
    try {
      const res = await fetch(`/api/modules/${activeModule}`);
      if (res.ok) {
        const data = await res.json();
        // Securely filter by approved only (should already be done by backend, but we enforce it just in case)
        const approvedOnly = (data.records || []).filter(r => r.status === "approved");
        setRecords(approvedOnly);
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

  // 4. Submit Feedback/Message to Site Manager
  const handleSendFeedback = (e) => {
    e.preventDefault();
    if (!feedback.trim()) return;
    setSubmittingFeedback(true);

    setTimeout(() => {
      setSentFeedback(true);
      setFeedback("");
      setSubmittingFeedback(false);
      setTimeout(() => setSentFeedback(false), 4000);
    }, 1000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-slate-500 text-sm mt-2">Loading Client Area...</p>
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

  // Timeline mockup for the overview dashboard
  const timelineSteps = [
    { name: "Planning & Permits", desc: "Acquire local licenses and verify architectural drawings.", status: "completed" },
    { name: "Site Excavation", desc: "Dig site foundations and clear land elements.", status: "completed" },
    { name: "Foundation Pouring", desc: "Pour concrete structures and reinforce pillars.", status: "active" },
    { name: "Structural Framing", desc: "Assemble steel beams and concrete structural frame.", status: "upcoming" },
    { name: "Interior Finishing", desc: "Install plumbing, electrical connections, and final details.", status: "upcoming" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar user={user} roleLabel="Client Area" roleColor="client" />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar activeModule={activeModule} setActiveModule={setActiveModule} role="client" />

        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeModule === "overview" ? (
            /* OVERVIEW MODULE PANEL */
            <div className="space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-black text-slate-900">Welcome, {user?.name}!</h1>
                  <p className="text-slate-500 text-sm">Review your building progress, invoice statuses, and contact project leaders.</p>
                </div>
                <div className="flex items-center gap-2 bg-white px-4 py-2 border border-slate-100 rounded-xl shadow-sm text-xs font-bold text-slate-600">
                  <Calendar className="w-4 h-4 text-primary-dark" />
                  <span>Delivery: Dec 2026</span>
                </div>
              </div>

              {/* Stats Summary cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 hover:shadow-md transition-all">
                  <div className="p-3 bg-primary-light text-primary-dark rounded-xl">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Project Location</p>
                    <h3 className="text-base font-black text-slate-900 mt-0.5">Downtown Plaza, Site C</h3>
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 hover:shadow-md transition-all">
                  <div className="p-3 bg-green-50 text-green-600 rounded-xl">
                    <DollarSign className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Payments Approved</p>
                    <h3 className="text-base font-black text-slate-900 mt-0.5">$185,000.00 USD</h3>
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 hover:shadow-md transition-all">
                  <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                    <PenTool className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Remaining Balance</p>
                    <h3 className="text-base font-black text-slate-900 mt-0.5">$45,000.00 USD</h3>
                  </div>
                </div>
              </div>

              <div className="grid lg:grid-cols-3 gap-6">
                {/* Construction Timeline milestones */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 lg:col-span-2 space-y-6">
                  <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" /> Construction Site Progress Timeline
                  </h2>

                  <div className="relative pl-6 border-l-2 border-slate-100 space-y-8 ml-2">
                    {timelineSteps.map((step, idx) => (
                      <div key={idx} className="relative">
                        <span className={`absolute -left-[33px] top-0.5 p-1 rounded-full border-2 ${
                          step.status === "completed" 
                            ? "bg-green-500 border-green-500 text-white" 
                            : step.status === "active"
                            ? "bg-primary border-primary text-slate-950 animate-pulse"
                            : "bg-white border-slate-200 text-slate-300"
                        }`}>
                          <CheckCircle className="w-3 h-3" />
                        </span>

                        <div>
                          <h3 className={`text-sm font-bold ${
                            step.status === "active" ? "text-primary-dark text-base" : "text-slate-800"
                          }`}>
                            {step.name}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed font-medium">
                            {step.desc}
                          </p>
                          {step.status === "active" && (
                            <span className="inline-block mt-1.5 px-2.5 py-0.5 bg-primary-light text-primary-dark text-[10px] font-bold uppercase rounded border border-primary/20">
                              Current Active Phase
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Message Project Manager */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-fit space-y-4 lg:col-span-1">
                  <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-primary" /> Message Project Manager
                  </h2>

                  {sentFeedback && (
                    <div className="p-3 bg-green-50 border-l-4 border-green-500 text-green-700 text-xs font-semibold rounded">
                      Message successfully sent to site supervisor.
                    </div>
                  )}

                  <form onSubmit={handleSendFeedback} className="space-y-4">
                    <p className="text-xs text-slate-400 leading-relaxed font-medium">
                      Have questions about structural updates, schedules, or payments? File a message directly with your project manager.
                    </p>
                    
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Message Content</label>
                      <textarea
                        rows="5"
                        required
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-none"
                        placeholder="I would like to request an inspection update on foundation progress..."
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingFeedback}
                      className="w-full py-2.5 px-4 rounded-xl text-slate-950 font-bold bg-primary hover:bg-primary-dark transition-all disabled:bg-slate-100 disabled:text-slate-400 flex items-center justify-center gap-1.5 shadow-sm hover:shadow cursor-pointer"
                    >
                      {submittingFeedback ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        "Send Message"
                      )}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ) : activeModule === "boq" ? (
            /* BOQ CLIENT MODULE — read-only approved progress view */
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-slate-900">Project BOQ Tracking</h1>
                <p className="text-slate-500 text-sm">Monitor work completion, approved financials, and download progress reports.</p>
              </div>
              <BOQClientView projects={projects} />
            </div>
          ) : activeModule === "finance" ? (
            /* FINANCE MODULE — client billing overview */
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-slate-900">Financial Overview</h1>
                <p className="text-slate-500 text-sm">Review project budget, payment statuses, and billing statements.</p>
              </div>
              <FinanceView projects={projects} role="client" />
            </div>
          ) : activeModule === "reports" ? (
            /* REPORTS MODULE — export-ready summaries */
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black text-slate-900">Project Reports</h1>
                <p className="text-slate-500 text-sm">Download progress, financial, and completion reports in PDF or CSV.</p>
              </div>
              <ReportsView projects={projects} />
            </div>
          ) : (
            /* MODULE ACTIVE PANEL (Projects, Tasks, etc.) */
            <div className="space-y-6">
              {/* Module Header */}
              <div className="flex justify-between items-center">
                <div>
                  <h1 className="text-2xl font-black text-slate-900 capitalize">{activeModule} Data</h1>
                  <p className="text-slate-500 text-sm">View approved project records or download formal PDF/Excel reports.</p>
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

              {/* Module Approved Summary card */}
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-3 w-fit pr-6">
                <div className="p-2.5 bg-green-50 text-green-600 rounded-lg">
                  <CheckCircle className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Approved records</p>
                  <h4 className="text-lg font-black text-slate-800">{records.length} Item{records.length !== 1 ? 's' : ''}</h4>
                </div>
              </div>

              {/* Data Table */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                <ModuleTable
                  module={activeModule}
                  records={resolvedRecords}
                  loading={loadingRecords}
                  role="client"
                />
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
