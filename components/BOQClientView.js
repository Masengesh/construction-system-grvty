'use client';

import { useState, useEffect } from 'react';
import { 
  Loader2, RefreshCw, FileSpreadsheet, Download, Info, CheckCircle2, DollarSign
} from 'lucide-react';
import { exportToPDF, exportToExcel } from '@/lib/exportHelper';

export default function BOQClientView({ projects }) {
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [boqItems, setBoqItems] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch BOQ items when selection changes
  useEffect(() => {
    if (!selectedProjectId) {
      setBoqItems([]);
      return;
    }
    fetchProjectBOQ();
  }, [selectedProjectId]);

  const fetchProjectBOQ = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/modules/boq`);
      if (res.ok) {
        const data = await res.json();
        // Filter locally by project
        const projectItems = (data.records || []).filter(item => item.project_id === selectedProjectId);
        setBoqItems(projectItems);
      }
    } catch (err) {
      console.error('Error fetching BOQ items for client:', err);
    } finally {
      setLoading(false);
    }
  };

  // Perform calculations
  const totalCost = boqItems.reduce((sum, item) => sum + parseFloat(item.total_amount || 0), 0);
  const completedCost = boqItems.reduce((sum, item) => sum + parseFloat(item.completed_cost || 0), 0);
  const remainingCost = boqItems.reduce((sum, item) => sum + parseFloat(item.remaining_cost || 0), 0);
  const progressPercent = totalCost > 0 ? (completedCost / totalCost) * 100 : 0;

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  // Export handlers
  const handleExportPDF = () => {
    if (boqItems.length === 0) return;
    const columns = [
      { key: 'item_name', label: 'Item Name' },
      { key: 'unit', label: 'Unit' },
      { key: 'quantity', label: 'Qty' },
      { key: 'unit_rate', label: 'Rate', format: 'currency' },
      { key: 'total_amount', label: 'Total Value', format: 'currency' },
      { key: 'completed_quantity', label: 'Completed Qty' },
      { key: 'completed_cost', label: 'Completed Cost', format: 'currency' },
      { key: 'remaining_cost', label: 'Remaining Cost', format: 'currency' }
    ];
    exportToPDF(`BOQ_Progress_${selectedProject?.name}`, columns, boqItems);
  };

  const handleExportExcel = () => {
    if (boqItems.length === 0) return;
    const columns = [
      { key: 'item_name', label: 'Item Name' },
      { key: 'unit', label: 'Unit' },
      { key: 'quantity', label: 'Qty' },
      { key: 'unit_rate', label: 'Rate', format: 'currency' },
      { key: 'total_amount', label: 'Total Value', format: 'currency' },
      { key: 'completed_quantity', label: 'Completed Qty' },
      { key: 'completed_cost', label: 'Completed Cost', format: 'currency' },
      { key: 'remaining_cost', label: 'Remaining Cost', format: 'currency' },
      { key: 'worked_details', label: 'Worked Details' },
      { key: 'notes', label: 'Notes' }
    ];
    exportToExcel(`BOQ_Progress_${selectedProject?.name}`, columns, boqItems);
  };

  return (
    <div className="space-y-6">
      {/* Top Selector Panel */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-black text-slate-900">Project BOQ Tracking</h2>
          <p className="text-xs text-slate-500">Monitor work completion percentages, approved financials, and download reports.</p>
        </div>
        <div className="min-w-[280px]">
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          >
            <option value="">— Select Your Project —</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>

      {selectedProjectId ? (
        <div className="space-y-6">
          {/* KPI Summary Cards */}
          {boqItems.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Overall progress gauge */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-5">
                {/* SVG Progress Circle */}
                <div className="relative w-16 h-16 shrink-0">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="32" cy="32" r="28" fill="transparent" stroke="#f1f5f9" strokeWidth="4" />
                    <circle 
                      cx="32" 
                      cy="32" 
                      r="28" 
                      fill="transparent" 
                      stroke="var(--color-primary, #7ec8e3)" 
                      strokeWidth="5" 
                      strokeDasharray={175.9}
                      strokeDashoffset={175.9 - (175.9 * progressPercent) / 100}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-xs font-black text-slate-800">
                    {progressPercent.toFixed(0)}%
                  </span>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Overall Progress</p>
                  <h3 className="text-xl font-black text-slate-800 mt-0.5">{progressPercent.toFixed(1)}%</h3>
                </div>
              </div>

              {/* Total contract value */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-blue-50 text-blue-500 rounded-xl">
                  <DollarSign className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Total Contract Value</p>
                  <h3 className="text-lg font-black text-slate-800 mt-0.5">${totalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}</h3>
                </div>
              </div>

              {/* Completed value */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-green-50 text-green-500 rounded-xl">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Approved Completed Cost</p>
                  <h3 className="text-lg font-black text-green-600 mt-0.5">${completedCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}</h3>
                </div>
              </div>

              {/* Remaining balance */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-amber-50 text-amber-500 rounded-xl">
                  <DollarSign className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Remaining Balance</p>
                  <h3 className="text-lg font-black text-slate-800 mt-0.5">${remainingCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}</h3>
                </div>
              </div>
            </div>
          )}

          {/* Table & Actions */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-4">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <span>Contract Line Item Progress</span>
                <span className="px-2 py-0.5 bg-green-50 text-green-700 border border-green-100 rounded text-[9px] font-black uppercase tracking-wider">
                  Approved Progress
                </span>
              </h3>
              
              <div className="flex gap-2">
                <button
                  onClick={fetchProjectBOQ}
                  disabled={loading}
                  className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 hover:text-slate-800 shadow-sm transition cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
                {boqItems.length > 0 && (
                  <>
                    <button
                      onClick={handleExportPDF}
                      className="flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-red-500" />
                      <span>Download PDF</span>
                    </button>
                    <button
                      onClick={handleExportExcel}
                      className="flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-green-600" />
                      <span>Export Excel</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : boqItems.length === 0 ? (
              <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <Info className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-slate-400 text-sm font-semibold">No approved progress records found for this project.</p>
                <p className="text-slate-300 text-xs mt-1">Check back soon once the project manager uploads and submits progress updates.</p>
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-100 rounded-xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase">
                      <th className="py-2.5 px-3">Item Description</th>
                      <th className="py-2.5 px-3 text-center">Unit</th>
                      <th className="py-2.5 px-3 text-right">Scope Qty</th>
                      <th className="py-2.5 px-3 text-right">Unit Rate</th>
                      <th className="py-2.5 px-3 text-right">Total Cost</th>
                      <th className="py-2.5 px-3 text-right text-green-700">Completed Qty</th>
                      <th className="py-2.5 px-3 text-right text-green-700">Completed Cost</th>
                      <th className="py-2.5 px-3 text-right">Remaining Qty</th>
                      <th className="py-2.5 px-3 text-right">Remaining Cost</th>
                      <th className="py-2.5 px-3">Worked Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 font-medium">
                    {boqItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 text-slate-700 font-bold">{item.item_name}</td>
                        <td className="py-2.5 px-3 text-slate-500 text-center">{item.unit}</td>
                        <td className="py-2.5 px-3 text-slate-500 text-right">{item.quantity.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-slate-500 text-right">${item.unit_rate.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-slate-700 text-right font-semibold">${item.total_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                        <td className="py-2.5 px-3 text-green-700 text-right font-black">{item.completed_quantity || 0}</td>
                        <td className="py-2.5 px-3 text-green-700 text-right font-bold">${(item.completed_cost || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                        <td className="py-2.5 px-3 text-slate-500 text-right">{(item.remaining_quantity !== null ? item.remaining_quantity : item.quantity).toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-slate-500 text-right">${(item.remaining_cost || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                        <td className="py-2.5 px-3 text-slate-500 max-w-[150px] truncate" title={item.worked_details || item.notes}>
                          {item.worked_details || item.notes || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white p-12 text-center border border-slate-100 rounded-2xl shadow-sm">
          <Info className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm font-semibold">Please select a project from the dropdown to check approved quantities and work status.</p>
        </div>
      )}
    </div>
  );
}
