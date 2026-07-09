'use client';

import { useState, useEffect } from 'react';
import { 
  Loader2, DollarSign, Wallet, ArrowUpRight, ArrowDownRight, 
  TrendingUp, CheckCircle, Percent, RefreshCw, BarChart2, Calendar, FileText
} from 'lucide-react';

export default function FinanceView({ projects, role }) {
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [financeSummary, setFinanceSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState('all'); // 'all' | 'Expense' | 'Payment' | 'Income'

  useEffect(() => {
    if (!selectedProjectId) {
      setFinanceSummary(null);
      setTransactions([]);
      return;
    }
    fetchFinanceData();
  }, [selectedProjectId]);

  const fetchFinanceData = async () => {
    setLoading(true);
    try {
      // 1. Fetch aggregated BOQ & project budget finance summary
      const sumRes = await fetch(`/api/finance/summary?project_id=${selectedProjectId}`);
      if (sumRes.ok) {
        const sumData = await sumRes.json();
        setFinanceSummary(sumData.summary);
      }

      // 2. Fetch raw transactions from finance module
      const txRes = await fetch(`/api/modules/finance`);
      if (txRes.ok) {
        const txData = await txRes.json();
        // Filter locally by project
        const filteredTx = (txData.records || []).filter(tx => tx.project_id === selectedProjectId);
        setTransactions(filteredTx);
      }
    } catch (err) {
      console.error('Error fetching finance details:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredTransactions = filterType === 'all' 
    ? transactions 
    : transactions.filter(t => t.transaction_type === filterType);

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  return (
    <div className="space-y-6">
      {/* Top Selector Panel */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-black text-slate-900">Project Financial Dashboard</h2>
          <p className="text-xs text-slate-500">Track contract costs, actual expenses, invoice payments, and budget metrics.</p>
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
        loading ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white border border-slate-100 rounded-2xl shadow-sm">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-slate-400 text-xs mt-2">Compiling financials...</p>
          </div>
        ) : financeSummary ? (
          <div className="space-y-6">
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Card 1: Budget */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-all">
                <div className="p-3 bg-sky-50 text-sky-600 rounded-xl">
                  <Wallet className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Project Budget</p>
                  <h3 className="text-lg font-black text-slate-800 mt-0.5">
                    ${(financeSummary.budget || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </h3>
                </div>
              </div>

              {/* Card 2: Total Contract Cost */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-all">
                <div className="p-3 bg-amber-50 text-amber-500 rounded-xl">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">BOQ Contract Total</p>
                  <h3 className="text-lg font-black text-slate-800 mt-0.5">
                    ${(financeSummary.total_project_cost || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </h3>
                </div>
              </div>

              {/* Card 3: Completed Cost */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-all">
                <div className="p-3 bg-green-50 text-green-500 rounded-xl">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Work Completed Value</p>
                  <h3 className="text-lg font-black text-green-600 mt-0.5">
                    ${(financeSummary.completed_cost || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </h3>
                </div>
              </div>

              {/* Card 4: Remaining Cost */}
              <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 hover:shadow-md transition-all">
                <div className="p-3 bg-purple-50 text-purple-500 rounded-xl">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">Remaining Balance</p>
                  <h3 className="text-lg font-black text-slate-800 mt-0.5">
                    ${(financeSummary.remaining_cost || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </h3>
                </div>
              </div>
            </div>

            {/* Sub-group: Visual Stats Card & Budget Bar */}
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Left Column: Visual gauges */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm lg:col-span-2 space-y-6">
                <h3 className="text-sm font-black text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-1.5">
                  <BarChart2 className="w-4 h-4 text-primary" /> Financial Progress Analytics
                </h3>

                {/* Gauge 1: Budget Usage */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-bold">
                    <span className="text-slate-500">Budget Usage (Completed Cost vs. Budget)</span>
                    <span className="text-slate-800">{financeSummary.budget_usage_percent.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden flex">
                    <div 
                      className={`h-full transition-all duration-500 ${
                        financeSummary.budget_usage_percent > 90 ? 'bg-red-500' : 'bg-primary'
                      }`} 
                      style={{ width: `${financeSummary.budget_usage_percent}%` }} 
                    />
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold">
                    <span>Work Done: ${(financeSummary.completed_cost).toLocaleString()}</span>
                    <span>Budget: ${(financeSummary.budget).toLocaleString()}</span>
                  </div>
                </div>

                {/* Gauge 2: Expenses vs Contract value */}
                <div className="space-y-2 pt-4 border-t border-slate-100">
                  <div className="flex justify-between items-center text-xs font-bold">
                    <span className="text-slate-500">Expense Burden (Actual Expenses vs. Contract Total)</span>
                    <span className="text-slate-800">
                      {financeSummary.total_project_cost > 0 
                        ? ((financeSummary.expenses_total / financeSummary.total_project_cost) * 100).toFixed(1) 
                        : '0'}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                    <div 
                      className="bg-red-400 h-full transition-all duration-500" 
                      style={{ 
                        width: `${financeSummary.total_project_cost > 0 
                          ? (financeSummary.expenses_total / financeSummary.total_project_cost) * 100 
                          : 0}%` 
                      }} 
                    />
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold">
                    <span>Expenses Recorded: ${(financeSummary.expenses_total).toLocaleString()}</span>
                    <span>BOQ Contract Total: ${(financeSummary.total_project_cost).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Payment statuses */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm lg:col-span-1 space-y-4">
                <h3 className="text-sm font-black text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-primary" /> Client Billing Status
                </h3>

                {/* Summary cards inside */}
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl text-center space-y-1">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Payment Status</p>
                  <p className={`text-base font-black uppercase tracking-wider ${
                    financeSummary.payment_status === 'Fully Paid' 
                      ? 'text-green-600' 
                      : financeSummary.payment_status === 'Partially Paid'
                      ? 'text-amber-600'
                      : 'text-red-500'
                  }`}>
                    {financeSummary.payment_status}
                  </p>
                </div>

                <div className="space-y-3 pt-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-semibold">Total Client Payments:</span>
                    <span className="font-bold text-slate-800">${financeSummary.payments_total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs border-t border-slate-100 pt-2">
                    <span className="text-slate-400 font-semibold">Total Contract Value:</span>
                    <span className="font-bold text-slate-800">${financeSummary.total_project_cost.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs border-t border-slate-100 pt-2">
                    <span className="text-slate-400 font-semibold">Outstanding Invoice:</span>
                    <span className="font-bold text-slate-800">
                      ${Math.max(0, financeSummary.total_project_cost - financeSummary.payments_total).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Financial Ledger (Transactions list) */}
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-4">
                <h3 className="text-sm font-black text-slate-900">Project Financial Ledger</h3>
                
                {/* Filters */}
                <div className="flex gap-1.5">
                  {[
                    { id: 'all', label: 'All Logs' },
                    { id: 'Payment', label: 'Client Payments' },
                    { id: 'Expense', label: 'Expenses' },
                  ].map(f => (
                    <button
                      key={f.id}
                      onClick={() => setFilterType(f.id)}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer border ${
                        filterType === f.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredTransactions.length === 0 ? (
                <div className="text-center py-10 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                  <DollarSign className="w-8 h-8 text-slate-300 mx-auto mb-1" />
                  <p className="text-xs text-slate-400 font-semibold">No financial records filed for this project.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase">
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Type</th>
                        <th className="py-2.5 px-3">Category</th>
                        <th className="py-2.5 px-3">Description</th>
                        <th className="py-2.5 px-3 text-right">Amount</th>
                        <th className="py-2.5 px-3">Approval</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 font-medium">
                      {filteredTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50">
                          <td className="py-3 px-3 text-slate-500 whitespace-nowrap flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            {tx.transaction_date ? new Date(tx.transaction_date).toLocaleDateString() : '—'}
                          </td>
                          <td className="py-3 px-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase flex items-center gap-1 w-fit ${
                              tx.transaction_type === 'Payment'
                                ? 'bg-green-50 text-green-700 border border-green-100'
                                : 'bg-red-50 text-red-700 border border-red-100'
                            }`}>
                              {tx.transaction_type === 'Payment' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                              {tx.transaction_type}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-700 font-bold">{tx.category || 'General'}</td>
                          <td className="py-3 px-3 text-slate-500 max-w-[240px] truncate" title={tx.description}>{tx.description || '—'}</td>
                          <td className={`py-3 px-3 text-right font-bold text-sm ${
                            tx.transaction_type === 'Payment' ? 'text-green-600' : 'text-red-500'
                          }`}>
                            ${parseFloat(tx.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              tx.status === 'approved'
                                ? 'bg-green-100 text-green-700'
                                : tx.status === 'rejected'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}>
                              {tx.status}
                            </span>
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
            <p className="text-slate-500 text-sm font-semibold">Failed to compile financials. Ensure a project BOQ has been uploaded.</p>
          </div>
        )
      ) : (
        <div className="bg-white p-12 text-center border border-slate-100 rounded-2xl shadow-sm">
          <Info className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm font-semibold">Please select a project from the dropdown to check budget utilization and invoice statuses.</p>
        </div>
      )}
    </div>
  );
}
