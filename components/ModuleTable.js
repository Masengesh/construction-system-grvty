'use client';

import { useState } from 'react';
import { Loader2, Check, X, MessageSquare, Pencil, Trash2, ChevronDown, ChevronUp, Download } from 'lucide-react';
import { MODULE_CONFIG } from '@/lib/moduleConfig';
import StatusBadge from '@/components/StatusBadge';
import { exportToPDF, exportToExcel } from '@/lib/exportHelper';

function formatValue(value, format) {
  if (value === null || value === undefined || value === '') return '—';
  if (format === 'currency') {
    const num = parseFloat(value);
    return isNaN(num) ? value : `$${num.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  }
  if (format === 'date') {
    try { return new Date(value).toLocaleDateString(); } catch { return value; }
  }
  if (format === 'badge') {
    return (
      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-xs font-bold uppercase">
        {value}
      </span>
    );
  }
  return String(value);
}

// Admin action row - approve / reject with comment
function AdminActionRow({ record, onAction }) {
  const [comment, setComment] = useState(record.admin_comment || '');
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const act = async (status) => {
    setLoading(true);
    await onAction(record.id, status, comment);
    setLoading(false);
    setOpen(false);
  };

  return (
    <div className="mt-2 space-y-2">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 font-semibold transition cursor-pointer"
      >
        <MessageSquare className="w-3 h-3" />
        {open ? 'Hide Actions' : 'Review'}
        {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
      </button>
      {open && (
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <textarea
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Add comment (optional)..."
            className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-primary resize-none"
          />
          <div className="flex gap-2">
            <button
              onClick={() => act('approved')}
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs font-bold rounded-lg bg-green-500 hover:bg-green-600 text-white transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
              Approve
            </button>
            <button
              onClick={() => act('rejected')}
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs font-bold rounded-lg bg-red-500 hover:bg-red-600 text-white transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <X className="w-3 h-3" />}
              Reject
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ModuleTable({
  module,
  records,
  loading,
  role,           // 'admin' | 'sub-admin' | 'client'
  onEdit,         // sub-admin: open edit form
  onDelete,       // sub-admin / admin
  onAction,       // admin: approve/reject
  statusFilter,
  setStatusFilter,
}) {
  const config = MODULE_CONFIG[module];
  if (!config) return null;

  // Filter by status
  const filtered =
    statusFilter === 'all'
      ? records
      : records.filter((r) => r.status === statusFilter);

  const canEdit = (record) =>
    role === 'sub-admin' && ['pending', 'rejected'].includes(record.status);
  const canDelete = (record) =>
    (role === 'sub-admin' && record.status === 'pending') || role === 'admin';

  const handleExportPDF = () => {
    exportToPDF(config.label, config.columns, filtered);
  };

  const handleExportExcel = () => {
    exportToExcel(config.label, config.columns, filtered);
  };

  return (
    <div className="space-y-4">
      {/* Filters & Export header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50/50 p-3 rounded-2xl border border-slate-100">
        {/* Status Filters (only for admin and sub-admin) */}
        {role !== 'client' ? (
          <div className="flex flex-wrap gap-1.5">
            {['all', 'pending', 'approved', 'rejected'].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize border transition cursor-pointer ${
                  statusFilter === s
                    ? 'bg-primary text-slate-950 border-primary shadow-sm'
                    : 'bg-white text-slate-500 border-slate-200 hover:border-primary/50'
                }`}
              >
                {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 border border-green-100 text-green-700 text-xs font-bold rounded-full uppercase tracking-wider">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full" />
            Approved Data Only
          </div>
        )}

        {/* Export actions (Available for everyone) */}
        <div className="flex items-center gap-2">
          {filtered.length > 0 && (
            <>
              <button
                onClick={handleExportPDF}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-primary text-slate-700 hover:text-slate-900 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                title="Download PDF Report"
              >
                <Download className="w-3.5 h-3.5 text-red-500" />
                <span className="hidden sm:inline">Download PDF</span>
              </button>
              <button
                onClick={handleExportExcel}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-primary text-slate-700 hover:text-slate-900 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                title="Export to Excel"
              >
                <Download className="w-3.5 h-3.5 text-green-600" />
                <span className="hidden sm:inline">Export to Excel</span>
              </button>
            </>
          )}
          <span className="text-xs text-slate-400 font-semibold px-2">
            {filtered.length} record{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-slate-400 mt-2">Loading {config.label}...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <p className="text-slate-400 text-sm font-semibold">No records found.</p>
          {role === 'sub-admin' && (
            <p className="text-slate-300 text-xs mt-1">Use the &quot;New Record&quot; button to add one.</p>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-50">
              <tr>
                {config.columns.map((col) => (
                  <th
                    key={col.key}
                    className="px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-400 whitespace-nowrap"
                  >
                    {col.label}
                  </th>
                ))}
                <th className="px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-400">
                  Status
                </th>
                {(role === 'admin' || role === 'sub-admin') && (
                  <th className="px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-400">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((record) => (
                <tr key={record.id} className="hover:bg-slate-50/60 transition-colors group">
                  {config.columns.map((col) => (
                    <td key={col.key} className="px-4 py-3 text-slate-700 whitespace-nowrap max-w-[200px] truncate">
                      {formatValue(record[col.key], col.format)}
                    </td>
                  ))}

                  {/* Status */}
                  <td className="px-4 py-3">
                    <div>
                      <StatusBadge status={record.status} />
                      {record.admin_comment && (
                        <p className="text-[10px] text-slate-400 mt-1 italic max-w-[160px] truncate">
                          💬 {record.admin_comment}
                        </p>
                      )}
                    </div>
                  </td>

                  {/* Actions */}
                  {(role === 'admin' || role === 'sub-admin') && (
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        {/* Sub-admin edit/delete */}
                        {role === 'sub-admin' && (
                          <div className="flex gap-1.5">
                            {canEdit(record) && (
                              <button
                                onClick={() => onEdit(record)}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-primary-light hover:text-primary-dark text-slate-500 transition cursor-pointer"
                                title="Edit"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canDelete(record) && (
                              <button
                                onClick={() => onDelete(record.id)}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-red-100 hover:text-red-600 text-slate-500 transition cursor-pointer"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                        {/* Admin approve/reject */}
                        {role === 'admin' && (
                          <div className="flex flex-col gap-1">
                            {canDelete(record) && (
                              <button
                                onClick={() => onDelete(record.id)}
                                className="p-1 rounded hover:bg-red-50 text-slate-300 hover:text-red-500 transition cursor-pointer self-start"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <AdminActionRow record={record} onAction={onAction} />
                          </div>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
