'use client';

import { useState, useEffect } from 'react';
import { 
  Loader2, BarChart2, Calendar, FileText, Download, Info, CheckCircle2, 
  TrendingUp, Activity, DollarSign, ListTodo
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function ReportsView({ projects }) {
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [reportType, setReportType] = useState('progress'); // 'progress' | 'weekly' | 'finance' | 'completion'
  const [loading, setLoading] = useState(false);
  
  // Data caches
  const [boqItems, setBoqItems] = useState([]);
  const [financeSummary, setFinanceSummary] = useState(null);
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    if (!selectedProjectId) {
      setBoqItems([]);
      setFinanceSummary(null);
      setTasks([]);
      return;
    }
    fetchReportData();
  }, [selectedProjectId]);

  const fetchReportData = async () => {
    setLoading(true);
    try {
      // 1. Fetch BOQ Items
      const boqRes = await fetch('/api/modules/boq');
      if (boqRes.ok) {
        const boqData = await boqRes.json();
        setBoqItems((boqData.records || []).filter(item => item.project_id === selectedProjectId));
      }

      // 2. Fetch Finance Summary
      const finRes = await fetch(`/api/finance/summary?project_id=${selectedProjectId}`);
      if (finRes.ok) {
        const finData = await finRes.json();
        setFinanceSummary(finData.summary);
      }

      // 3. Fetch Tasks
      const tasksRes = await fetch('/api/modules/tasks');
      if (tasksRes.ok) {
        const tasksData = await tasksRes.json();
        setTasks((tasksData.records || []).filter(t => t.project_id === selectedProjectId));
      }
    } catch (err) {
      console.error('Error fetching report data:', err);
    } finally {
      setLoading(false);
    }
  };

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  // Performance calculations
  const totalCost = boqItems.reduce((sum, item) => sum + parseFloat(item.total_amount || 0), 0);
  const completedCost = boqItems.reduce((sum, item) => sum + parseFloat(item.completed_cost || 0), 0);
  const remainingCost = boqItems.reduce((sum, item) => sum + parseFloat(item.remaining_cost || 0), 0);
  const completionPercent = totalCost > 0 ? (completedCost / totalCost) * 100 : 0;

  // 1. DAILY PROGRESS DATA (Items showing some progress)
  const dailyProgressItems = boqItems.filter(item => item.completed_quantity > 0);

  // 2. WEEKLY SUMMARY DATA
  const completedTasks = tasks.filter(t => t.status === 'approved');
  const pendingTasks = tasks.filter(t => t.status === 'pending');
  const tasksCompPercent = tasks.length > 0 ? (completedTasks.length / tasks.length) * 100 : 0;

  // Export handlers
  const handleExportPDF = () => {
    if (!selectedProjectId) return;
    const doc = new jsPDF();
    const title = `${selectedProject?.name} - ${getReportTitle()}`;
    
    // Header
    doc.setFontSize(18);
    doc.setTextColor(33, 43, 54); // Slate 800
    doc.text(title, 14, 20);
    
    doc.setFontSize(9);
    doc.setTextColor(145, 158, 171); // Slate 400
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 26);
    doc.text(`Project Location: ${selectedProject?.location || '—'}`, 14, 31);
    
    // Add brief statistics block
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    doc.text(`Overall Progress: ${completionPercent.toFixed(1)}%`, 14, 40);
    doc.text(`Contract Sum: $${totalCost.toLocaleString()}`, 14, 45);
    doc.text(`Work Completed: $${completedCost.toLocaleString()}`, 14, 50);

    let headers = [];
    let rows = [];

    if (reportType === 'progress') {
      headers = ['Item Description', 'Unit', 'Total Qty', 'Completed Qty', 'Rate', 'Completed Value', 'Notes'];
      rows = dailyProgressItems.map(item => [
        item.item_name,
        item.unit,
        item.quantity.toLocaleString(),
        item.completed_quantity.toLocaleString(),
        `$${item.unit_rate.toLocaleString()}`,
        `$${item.completed_cost.toLocaleString()}`,
        item.worked_details || item.notes || '—'
      ]);
    } else if (reportType === 'weekly') {
      headers = ['Metric Key', 'Status / Count', 'Description'];
      rows = [
        ['Overall Completion', `${completionPercent.toFixed(1)}%`, 'Aggregated BOQ item progress'],
        ['Total Project cost', `$${totalCost.toLocaleString()}`, 'BOQ Baseline valuation'],
        ['Work Completed Value', `$${completedCost.toLocaleString()}`, 'Valuation of approved items'],
        ['Tasks Approved', `${completedTasks.length} / ${tasks.length}`, 'Site management schedules approved'],
        ['Pending Approvals', `${pendingTasks.length}`, 'Tasks awaiting administrator review']
      ];
    } else if (reportType === 'finance') {
      headers = ['Budget Parameter', 'Value (USD)', 'Notes'];
      if (financeSummary) {
        rows = [
          ['Project Budget Limit', `$${financeSummary.budget.toLocaleString()}`, 'Assigned budget at project creation'],
          ['BOQ Contract Total', `$${financeSummary.total_project_cost.toLocaleString()}`, 'Valuation of uploaded items'],
          ['Work Completed Cost', `$${financeSummary.completed_cost.toLocaleString()}`, 'Valuation of approved progress'],
          ['Outstanding Contract Balance', `$${financeSummary.remaining_cost.toLocaleString()}`, 'Balance to complete contract'],
          ['Project Expenses Logged', `$${financeSummary.expenses_total.toLocaleString()}`, 'Materials, procurement and labor bills'],
          ['Payments Received from Client', `$${financeSummary.payments_total.toLocaleString()}`, 'Total approved payment invoices'],
          ['Payment Status', financeSummary.payment_status.toUpperCase(), 'Outstanding bills evaluation']
        ];
      }
    } else if (reportType === 'completion') {
      headers = ['Item Name', 'Unit', 'Contract Qty', 'Completed Qty', 'Remaining Qty', 'Progress %'];
      rows = boqItems.map(item => {
        const itemPercent = item.quantity > 0 ? (item.completed_quantity / item.quantity) * 100 : 0;
        return [
          item.item_name,
          item.unit,
          item.quantity.toLocaleString(),
          (item.completed_quantity || 0).toLocaleString(),
          (item.remaining_quantity !== null ? item.remaining_quantity : item.quantity).toLocaleString(),
          `${itemPercent.toFixed(1)}%`
        ];
      });
    }

    autoTable(doc, {
      startY: 56,
      head: [headers],
      body: rows,
      theme: 'striped',
      headStyles: {
        fillColor: [126, 200, 227], // Primary Color
        textColor: [255, 255, 255],
        fontSize: 9,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [51, 65, 85]
      },
      margin: { top: 55, right: 14, bottom: 20, left: 14 }
    });

    doc.save(`${selectedProject?.name.toLowerCase().replace(/ /g, '_')}_${reportType}_report.pdf`);
  };

  const handleExportCSV = () => {
    if (!selectedProjectId) return;
    let csvContent = "data:text/csv;charset=utf-8,";
    
    // Append Title and timestamp
    csvContent += `hashihive CMS Report - ${getReportTitle()}\n`;
    csvContent += `Project: ${selectedProject?.name}\n`;
    csvContent += `Generated: ${new Date().toLocaleString()}\n\n`;

    let headers = [];
    let rows = [];

    if (reportType === 'progress') {
      headers = ['Item Description', 'Unit', 'Total Qty', 'Completed Qty', 'Rate', 'Completed Value', 'Notes'];
      rows = dailyProgressItems.map(item => [
        `"${item.item_name}"`,
        item.unit,
        item.quantity,
        item.completed_quantity,
        item.unit_rate,
        item.completed_cost,
        `"${item.worked_details || item.notes || ''}"`
      ]);
    } else if (reportType === 'weekly') {
      headers = ['Metric Key', 'Status / Count', 'Description'];
      rows = [
        ['Overall Completion', `${completionPercent.toFixed(1)}%`, 'Aggregated BOQ item progress'],
        ['Total Project Cost', totalCost, 'BOQ Baseline valuation'],
        ['Work Completed Value', completedCost, 'Valuation of approved items'],
        ['Tasks Approved', completedTasks.length, 'Site management schedules approved'],
        ['Tasks Total', tasks.length, 'Total registered tasks'],
        ['Pending Tasks Review', pendingTasks.length, 'Tasks awaiting review']
      ];
    } else if (reportType === 'finance' && financeSummary) {
      headers = ['Budget Parameter', 'Value', 'Notes'];
      rows = [
        ['Project Budget', financeSummary.budget, 'Assigned budget limit'],
        ['BOQ Contract Total', financeSummary.total_project_cost, 'Valuation of uploaded items'],
        ['Work Completed Cost', financeSummary.completed_cost, 'Valuation of approved progress'],
        ['Remaining cost', financeSummary.remaining_cost, 'Balance to complete contract'],
        ['Expenses Total', financeSummary.expenses_total, 'Materials, procurement and labor bills'],
        ['Payments Total', financeSummary.payments_total, 'Total approved payment invoices'],
        ['Payment Status', financeSummary.payment_status, 'Outstanding bills evaluation']
      ];
    } else if (reportType === 'completion') {
      headers = ['Item Name', 'Unit', 'Contract Qty', 'Completed Qty', 'Remaining Qty', 'Progress Percent'];
      rows = boqItems.map(item => {
        const itemPercent = item.quantity > 0 ? (item.completed_quantity / item.quantity) * 100 : 0;
        return [
          `"${item.item_name}"`,
          item.unit,
          item.quantity,
          item.completed_quantity || 0,
          item.remaining_quantity !== null ? item.remaining_quantity : item.quantity,
          itemPercent.toFixed(2)
        ];
      });
    }

    csvContent += headers.join(",") + "\n";
    rows.forEach(row => {
      csvContent += row.join(",") + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${selectedProject?.name.toLowerCase().replace(/ /g, '_')}_${reportType}_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getReportTitle = () => {
    switch (reportType) {
      case 'progress': return 'Daily Progress Report';
      case 'weekly': return 'Weekly Summary Report';
      case 'finance': return 'Project Financial Report';
      case 'completion': return 'Project Completion Progress';
      default: return 'Project Report';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Selector Panel */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-black text-slate-900">Project Reports Center</h2>
          <p className="text-xs text-slate-500">Compile operational summaries, analyze metrics, and export data in PDF/CSV.</p>
        </div>
        <div className="min-w-[280px]">
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          >
            <option value="">— Select Project —</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>

      {selectedProjectId ? (
        <div className="space-y-6">
          {/* Report Type Selector Tabs */}
          <div className="flex border-b border-slate-200 gap-6">
            {[
              { id: 'progress', label: 'Daily Progress', icon: Activity },
              { id: 'weekly', label: 'Weekly Summary', icon: Calendar },
              { id: 'finance', label: 'Financial Report', icon: DollarSign },
              { id: 'completion', label: 'Project Completion %', icon: ListTodo },
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = reportType === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setReportType(tab.id)}
                  className={`flex items-center gap-2 pb-4 text-sm font-bold border-b-2 transition-all cursor-pointer ${
                    isActive 
                      ? 'border-primary text-slate-950 font-black' 
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Action Export Row */}
          <div className="bg-white px-6 py-4 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">{getReportTitle()} Preview</span>
            <div className="flex gap-2">
              <button
                onClick={handleExportPDF}
                className="flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-red-500" />
                <span>Export PDF</span>
              </button>
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-green-600" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white border border-slate-100 rounded-2xl shadow-sm">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-slate-400 text-xs mt-2">Compiling report data...</p>
            </div>
          ) : (
            /* REPORT RENDER CONTAINER */
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
              
              {/* Report 1: Daily Progress */}
              {reportType === 'progress' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="font-bold text-slate-900 text-sm">Site Progress Log (Items showing completed quantities)</h3>
                    <span className="text-[10px] text-slate-400 font-bold">{dailyProgressItems.length} active tasks</span>
                  </div>
                  {dailyProgressItems.length === 0 ? (
                    <div className="text-center py-10 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                      <p className="text-xs text-slate-400 font-semibold">No work progress recorded yet.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase">
                            <th className="py-2 px-3">Item Name</th>
                            <th className="py-2 px-3 text-center">Unit</th>
                            <th className="py-2 px-3 text-right">Scope Qty</th>
                            <th className="py-2 px-3 text-right">Completed Qty</th>
                            <th className="py-2 px-3 text-right">Rate</th>
                            <th className="py-2 px-3 text-right">Completed Value</th>
                            <th className="py-2 px-3">Worked Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 font-medium">
                          {dailyProgressItems.map(item => (
                            <tr key={item.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-3 text-slate-700 font-bold">{item.item_name}</td>
                              <td className="py-2.5 px-3 text-slate-500 text-center">{item.unit}</td>
                              <td className="py-2.5 px-3 text-slate-500 text-right">{item.quantity.toLocaleString()}</td>
                              <td className="py-2.5 px-3 text-green-600 text-right font-black">{item.completed_quantity.toLocaleString()}</td>
                              <td className="py-2.5 px-3 text-slate-500 text-right">${item.unit_rate.toLocaleString()}</td>
                              <td className="py-2.5 px-3 text-slate-700 text-right font-bold">${item.completed_cost.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                              <td className="py-2.5 px-3 text-slate-500 max-w-[160px] truncate" title={item.worked_details}>{item.worked_details || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Report 2: Weekly Summary */}
              {reportType === 'weekly' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="font-bold text-slate-900 text-sm">Project Weekly Status Summary</h3>
                    <span className="text-xs text-slate-500 font-bold">{selectedProject?.name}</span>
                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Progress KPI Card */}
                    <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Overall Progress Completion</p>
                      <h4 className="text-xl font-black text-slate-800">{completionPercent.toFixed(1)}%</h4>
                      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div className="bg-primary h-full" style={{ width: `${completionPercent}%` }} />
                      </div>
                    </div>

                    {/* Cost KPI Card */}
                    <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Work Value Completed</p>
                      <h4 className="text-xl font-black text-green-600">
                        ${completedCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </h4>
                      <p className="text-[10px] text-slate-400">of total contract value: ${totalCost.toLocaleString()}</p>
                    </div>

                    {/* Schedule/Tasks KPI Card */}
                    <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Schedules Tasks Status</p>
                      <h4 className="text-xl font-black text-slate-800">{tasksCompPercent.toFixed(0)}%</h4>
                      <p className="text-[10px] text-slate-500 font-bold">
                        {completedTasks.length} Approved / {tasks.length} Total tasks
                      </p>
                    </div>
                  </div>

                  {/* Tasks List Summary */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-wide">Tasks Status Ledger</h4>
                    {tasks.length === 0 ? (
                      <p className="text-xs text-slate-400 font-semibold py-4 text-center bg-slate-50 rounded-xl">No scheduling tasks recorded.</p>
                    ) : (
                      <div className="overflow-x-auto border border-slate-100 rounded-xl">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-slate-50">
                            <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase">
                              <th className="py-2 px-3">Title</th>
                              <th className="py-2 px-3">Assigned</th>
                              <th className="py-2 px-3">Priority</th>
                              <th className="py-2 px-3">Status</th>
                              <th className="py-2 px-3">Due Date</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50 font-medium">
                            {tasks.map(t => (
                              <tr key={t.id} className="hover:bg-slate-50">
                                <td className="py-2.5 px-3 text-slate-700 font-bold">{t.title}</td>
                                <td className="py-2.5 px-3 text-slate-500">{t.assigned_to || '—'}</td>
                                <td className="py-2.5 px-3 text-slate-500 uppercase">{t.priority}</td>
                                <td className="py-2.5 px-3">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                    t.status === 'approved' 
                                      ? 'bg-green-100 text-green-700' 
                                      : t.status === 'rejected'
                                      ? 'bg-red-100 text-red-700'
                                      : 'bg-amber-100 text-amber-700'
                                  }`}>
                                    {t.status}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-slate-400">{t.due_date ? new Date(t.due_date).toLocaleDateString() : '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Report 3: Financial Report */}
              {reportType === 'finance' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="font-bold text-slate-900 text-sm">Project Financial Balance Sheet</h3>
                    <span className="text-xs text-slate-500 font-bold">{selectedProject?.name}</span>
                  </div>

                  {financeSummary ? (
                    <div className="space-y-6">
                      {/* Financial parameters table */}
                      <div className="overflow-x-auto border border-slate-100 rounded-xl">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-slate-50">
                            <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase">
                              <th className="py-2.5 px-4">Financial Parameter</th>
                              <th className="py-2.5 px-4 text-right">Value (USD)</th>
                              <th className="py-2.5 px-4">Explanation / Notes</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50 font-medium text-slate-700">
                            <tr>
                              <td className="py-3 px-4 font-bold">Project Allocated Budget</td>
                              <td className="py-3 px-4 text-right font-bold">${financeSummary.budget.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                              <td className="py-3 px-4 text-slate-400">Assigned budget ceiling at project planning</td>
                            </tr>
                            <tr>
                              <td className="py-3 px-4 font-bold">BOQ Contract Total Cost</td>
                              <td className="py-3 px-4 text-right font-bold">${financeSummary.total_project_cost.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                              <td className="py-3 px-4 text-slate-400">Sum of contract baseline uploaded items</td>
                            </tr>
                            <tr>
                              <td className="py-3 px-4 font-bold text-green-700">Valuation of Work Completed</td>
                              <td className="py-3 px-4 text-right font-bold text-green-700">${financeSummary.completed_cost.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                              <td className="py-3 px-4 text-green-600/80">Value of approved quantity items completed</td>
                            </tr>
                            <tr>
                              <td className="py-3 px-4 font-bold">Outstanding Balance to Complete</td>
                              <td className="py-3 px-4 text-right font-bold">${financeSummary.remaining_cost.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                              <td className="py-3 px-4 text-slate-400">Remaining contract value to run the project</td>
                            </tr>
                            <tr>
                              <td className="py-3 px-4 font-bold text-red-600">Site Expenses Logged</td>
                              <td className="py-3 px-4 text-right font-bold text-red-600">${financeSummary.expenses_total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                              <td className="py-3 px-4 text-red-500/80">Expenses recorded (materials, labor invoices)</td>
                            </tr>
                            <tr>
                              <td className="py-3 px-4 font-bold text-green-700">Payments Invoiced & Paid</td>
                              <td className="py-3 px-4 text-right font-bold text-green-700">${financeSummary.payments_total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                              <td className="py-3 px-4 text-green-600/80">Payments received from the client for work progress</td>
                            </tr>
                            <tr className="bg-slate-50/50">
                              <td className="py-3 px-4 font-black">Client Payment Status</td>
                              <td className="py-3 px-4 text-right font-black uppercase text-primary-dark">{financeSummary.payment_status}</td>
                              <td className="py-3 px-4 text-slate-500 font-bold">
                                {financeSummary.payment_status === 'Fully Paid' 
                                  ? 'No outstanding client balances.' 
                                  : `Outstanding client invoice: $${Math.max(0, financeSummary.total_project_cost - financeSummary.payments_total).toLocaleString()}`}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 py-4 text-center">Failed to load finance data.</p>
                  )}
                </div>
              )}

              {/* Report 4: Project Completion % */}
              {reportType === 'completion' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="font-bold text-slate-900 text-sm">Itemized BOQ Line-Item Completion Progress</h3>
                    <span className="text-xs text-slate-500 font-bold">Overall completion: {completionPercent.toFixed(1)}%</span>
                  </div>

                  {boqItems.length === 0 ? (
                    <p className="text-xs text-slate-400 font-semibold py-4 text-center">No BOQ items uploaded.</p>
                  ) : (
                    <div className="overflow-x-auto border border-slate-100 rounded-xl">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase">
                            <th className="py-2.5 px-3">Item Name</th>
                            <th className="py-2.5 px-3 text-center">Unit</th>
                            <th className="py-2.5 px-3 text-right">Scope Qty</th>
                            <th className="py-2.5 px-3 text-right text-green-700">Completed Qty</th>
                            <th className="py-2.5 px-3 text-right">Remaining Qty</th>
                            <th className="py-2.5 px-3">Completion Percentage</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 font-medium">
                          {boqItems.map(item => {
                            const itemPercent = item.quantity > 0 ? (item.completed_quantity / item.quantity) * 100 : 0;
                            return (
                              <tr key={item.id} className="hover:bg-slate-50">
                                <td className="py-3 px-3 text-slate-700 font-bold">{item.item_name}</td>
                                <td className="py-3 px-3 text-slate-500 text-center">{item.unit}</td>
                                <td className="py-3 px-3 text-slate-500 text-right">{item.quantity.toLocaleString()}</td>
                                <td className="py-3 px-3 text-green-700 text-right font-black">{(item.completed_quantity || 0).toLocaleString()}</td>
                                <td className="py-3 px-3 text-slate-500 text-right">{(item.remaining_quantity !== null ? item.remaining_quantity : item.quantity).toLocaleString()}</td>
                                <td className="py-3 px-3 min-w-[180px]">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-bold text-slate-600 w-10 text-right">{itemPercent.toFixed(0)}%</span>
                                    <div className="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden">
                                      <div 
                                        className={`h-full transition-all duration-300 ${
                                          itemPercent === 100 
                                            ? 'bg-green-500' 
                                            : itemPercent > 0 
                                            ? 'bg-primary' 
                                            : 'bg-transparent'
                                        }`} 
                                        style={{ width: `${itemPercent}%` }} 
                                      />
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white p-12 text-center border border-slate-100 rounded-2xl shadow-sm">
          <Info className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm font-semibold">Please select a project from the dropdown above to compile and view reports.</p>
        </div>
      )}
    </div>
  );
}
