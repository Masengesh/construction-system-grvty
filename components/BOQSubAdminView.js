'use client';

import { useState, useEffect, useRef } from 'react';
import { 
  Loader2, Check, AlertCircle, Save, Send, RefreshCw, 
  HelpCircle, Info, ChevronRight, CornerDownRight, XCircle
} from 'lucide-react';

export default function BOQSubAdminView({ user }) {
  const [assignments, setAssignments] = useState([]);
  const [loadingAssignments, setLoadingAssignments] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  
  // BOQ Update states
  const [activeUpdate, setActiveUpdate] = useState(null);
  const [items, setItems] = useState([]);
  const [loadingBoq, setLoadingBoq] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Cell inline editing state
  const [editingCell, setEditingCell] = useState(null); // { itemId, field }
  const [saveStatus, setSaveStatus] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  
  // Ref to handle clicks outside the active editing cell
  const tableRef = useRef(null);

  // 1. Fetch assigned projects on mount
  useEffect(() => {
    fetchAssignedProjects();
  }, []);

  // 2. Fetch BOQ updates when project selection changes
  useEffect(() => {
    if (!selectedProjectId) {
      setActiveUpdate(null);
      setItems([]);
      return;
    }
    fetchActiveBOQUpdate();
  }, [selectedProjectId]);

  const fetchAssignedProjects = async () => {
    setLoadingAssignments(true);
    try {
      const res = await fetch('/api/projects/assign');
      if (res.ok) {
        const data = await res.json();
        setAssignments(data.assignments || []);
      }
    } catch (err) {
      console.error('Error fetching assigned projects:', err);
    } finally {
      setLoadingAssignments(false);
    }
  };

  const fetchActiveBOQUpdate = async () => {
    setLoadingBoq(true);
    setSaveStatus('idle');
    try {
      const res = await fetch(`/api/boq/updates?project_id=${selectedProjectId}`);
      if (res.ok) {
        const data = await res.json();
        setActiveUpdate(data.activeUpdate);
        setItems(data.items || []);
      }
    } catch (err) {
      console.error('Error fetching active BOQ update:', err);
    } finally {
      setLoadingBoq(false);
    }
  };

  // 3. Inline editing change handler
  const handleCellChange = (itemId, field, value) => {
    setItems(prevItems => 
      prevItems.map(item => {
        if (item.id === itemId) {
          const updatedItem = { ...item, [field]: value };
          
          // If editing quantity, perform real-time Excel-like calculations
          if (field === 'completed_quantity') {
            const completedQty = parseFloat(value || 0);
            const rate = parseFloat(item.unit_rate || 0);
            const qtyScope = parseFloat(item.quantity || 0);
            const totalCost = parseFloat(item.total_amount || 0);
            
            updatedItem.completed_cost = completedQty * rate;
            updatedItem.remaining_quantity = qtyScope - completedQty;
            updatedItem.remaining_cost = totalCost - updatedItem.completed_cost;
          }
          
          return updatedItem;
        }
        return item;
      })
    );
  };

  // 4. Auto-save trigger on blur
  const handleCellBlur = async (itemId, field, value) => {
    setEditingCell(null);
    if (!activeUpdate) return;

    setSaveStatus('saving');
    const item = items.find(i => i.id === itemId);
    if (!item) return;

    try {
      const res = await fetch('/api/boq/updates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boq_update_id: activeUpdate.id,
          boq_item_id: item.boq_item_id,
          completed_quantity: item.completed_quantity,
          worked_details: item.worked_details,
          notes: item.notes
        })
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Auto-save failed.');
      
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus(prev => prev === 'saved' ? 'idle' : prev), 2000);
    } catch (err) {
      console.error('Auto-save error:', err);
      setSaveStatus('error');
    }
  };

  // 5. Submit for approval
  const handleSubmitForApproval = async () => {
    if (!activeUpdate || submitting) return;
    if (!confirm('Are you sure you want to submit this progress update for Admin review? You won\'t be able to edit cells while pending approval.')) return;
    
    setSubmitting(true);
    try {
      const res = await fetch('/api/boq/updates', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ boq_update_id: activeUpdate.id })
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Failed to submit update.');

      alert('BOQ update submitted successfully!');
      fetchActiveBOQUpdate();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const isEditable = activeUpdate && (activeUpdate.status === 'draft' || activeUpdate.status === 'rejected');

  // Aggregated calculations for active project updates
  const totalCost = items.reduce((sum, item) => sum + parseFloat(item.total_amount || 0), 0);
  const completedCost = items.reduce((sum, item) => sum + parseFloat(item.completed_cost || 0), 0);
  const remainingCost = items.reduce((sum, item) => sum + parseFloat(item.remaining_cost || 0), 0);
  const overallProgress = totalCost > 0 ? (completedCost / totalCost) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Top Selector Panel */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-black text-slate-900">Manage Site BOQ Progress</h2>
          <p className="text-xs text-slate-500">Record completed quantities, worked particulars, and auto-save updates for approval.</p>
        </div>
        <div className="min-w-[280px]">
          {loadingAssignments ? (
            <div className="flex items-center justify-center py-2">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            </div>
          ) : (
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            >
              <option value="">— Choose Assigned Project —</option>
              {assignments.map((assign) => (
                <option key={assign.project_id} value={assign.project_id}>
                  {assign.projects?.name || 'Unnamed Project'}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {selectedProjectId ? (
        <div className="space-y-6">
          {/* Status Bar */}
          {activeUpdate && (
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-400">Submission Version:</span>
                <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-xs font-bold uppercase">
                  v{activeUpdate.version}
                </span>
                
                <span className="text-xs font-bold text-slate-400">Status:</span>
                <span className={`px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                  activeUpdate.status === 'approved' 
                    ? 'bg-green-100 text-green-700 border border-green-200' 
                    : activeUpdate.status === 'rejected'
                    ? 'bg-red-100 text-red-700 border border-red-200'
                    : activeUpdate.status === 'pending_approval'
                    ? 'bg-amber-100 text-amber-700 border border-amber-200 animate-pulse'
                    : 'bg-blue-100 text-blue-700 border border-blue-200'
                }`}>
                  {activeUpdate.status.replace('_', ' ')}
                </span>

                {/* Auto-save status feedback */}
                {saveStatus !== 'idle' && (
                  <span className={`ml-4 text-xs font-bold flex items-center gap-1.5 transition-all duration-300 ${
                    saveStatus === 'saving' 
                      ? 'text-slate-400' 
                      : saveStatus === 'saved'
                      ? 'text-green-600'
                      : 'text-red-500'
                  }`}>
                    {saveStatus === 'saving' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {saveStatus === 'saved' && <Check className="w-3.5 h-3.5" />}
                    {saveStatus === 'saving' && 'Saving...'}
                    {saveStatus === 'saved' && 'Progress Saved'}
                    {saveStatus === 'error' && 'Save failed! Try clicking cell again.'}
                  </span>
                )}
              </div>

              {/* Submit for approval action */}
              {isEditable && (
                <button
                  onClick={handleSubmitForApproval}
                  disabled={submitting || items.length === 0}
                  className="flex items-center gap-1.5 px-4.5 py-2.5 bg-primary hover:bg-primary-dark text-slate-950 font-bold rounded-xl text-xs shadow-md hover:shadow-lg transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Update for Review</span>
                </button>
              )}
            </div>
          )}

          {/* Rejection comment banner */}
          {activeUpdate && activeUpdate.status === 'rejected' && activeUpdate.admin_comment && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl text-red-800 text-xs font-semibold flex items-start gap-2 shadow-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-bold">Update Rejected by Admin:</p>
                <p className="mt-1 text-red-600 italic font-medium">&quot;{activeUpdate.admin_comment}&quot;</p>
                <p className="mt-1.5 text-[10px] text-slate-400">Please review the comments, edit the completed quantities below, and resubmit.</p>
              </div>
            </div>
          )}

          {/* Metrics summary grid */}
          {items.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total BOQ Baseline</p>
                <h4 className="text-base font-black text-slate-800 mt-1">
                  ${totalCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </h4>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Proposed Completed Cost</p>
                <h4 className="text-base font-black text-green-600 mt-1">
                  ${completedCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </h4>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Proposed Remaining Cost</p>
                <h4 className="text-base font-black text-slate-600 mt-1">
                  ${remainingCost.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </h4>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Overall Project Progress</p>
                <div className="flex items-center gap-2 mt-1">
                  <h4 className="text-base font-black text-slate-800">{overallProgress.toFixed(1)}%</h4>
                  <div className="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-primary h-full transition-all duration-500" style={{ width: `${overallProgress}%` }} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Excel-like Table */}
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                <span>BOQ Quantities Checklist</span>
                {isEditable ? (
                  <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                    <Info className="w-3.5 h-3.5" /> Double-click a cell under completed quantity/notes to edit. Auto-saves on click-away.
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5 text-red-400" /> Read-Only Mode (Pending Review / Approved)
                  </span>
                )}
              </h3>
              <button
                onClick={fetchActiveBOQUpdate}
                disabled={loadingBoq}
                className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 transition cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loadingBoq ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {loadingBoq ? (
              <div className="flex flex-col items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-slate-400 text-sm font-semibold">No baseline BOQ items found for this project.</p>
                <p className="text-slate-300 text-xs mt-1">Please ask your Administrator to upload a BOQ file first.</p>
              </div>
            ) : (
              <div ref={tableRef} className="overflow-x-auto border border-slate-100 rounded-xl">
                <table className="w-full text-left text-xs border-collapse font-sans">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase">
                      <th className="py-2.5 px-3">Item Description</th>
                      <th className="py-2.5 px-3 text-center">Unit</th>
                      <th className="py-2.5 px-3 text-right">Scope Qty</th>
                      <th className="py-2.5 px-3 text-right">Unit Rate</th>
                      <th className="py-2.5 px-3 text-right">Total Cost</th>
                      <th className="py-2.5 px-3 text-right bg-amber-50/20 text-slate-600">Completed Qty</th>
                      <th className="py-2.5 px-3 text-right">Completed Cost</th>
                      <th className="py-2.5 px-3 text-right">Remaining Qty</th>
                      <th className="py-2.5 px-3 text-right">Remaining Cost</th>
                      <th className="py-2.5 px-3 bg-amber-50/20 text-slate-600">Worked Details</th>
                      <th className="py-2.5 px-3 bg-amber-50/20 text-slate-600">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50 transition-colors group">
                        {/* 1. Item Name (Read only) */}
                        <td className="py-3 px-3 text-slate-700 font-bold max-w-[200px] truncate" title={item.item_name}>
                          {item.item_name}
                        </td>
                        
                        {/* 2. Unit (Read only) */}
                        <td className="py-3 px-3 text-slate-500 text-center">{item.unit}</td>
                        
                        {/* 3. Original Scope Quantity (Read only) */}
                        <td className="py-3 px-3 text-slate-500 text-right">{item.quantity.toLocaleString()}</td>
                        
                        {/* 4. Unit Rate (Read only) */}
                        <td className="py-3 px-3 text-slate-500 text-right">${item.unit_rate.toLocaleString()}</td>
                        
                        {/* 5. Total Cost (Read only) */}
                        <td className="py-3 px-3 text-slate-700 text-right font-semibold">${item.total_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                        
                        {/* 6. Completed Quantity (Inline Editable) */}
                        <td 
                          onDoubleClick={() => isEditable && setEditingCell({ itemId: item.id, field: 'completed_quantity' })}
                          className={`py-2 px-3 text-right font-black select-none ${
                            isEditable 
                              ? 'bg-amber-50/20 hover:bg-primary-light/40 border border-transparent hover:border-primary/30 rounded cursor-pointer' 
                              : 'bg-slate-50/30'
                          }`}
                        >
                          {editingCell?.itemId === item.id && editingCell?.field === 'completed_quantity' ? (
                            <input
                              type="number"
                              defaultValue={item.completed_quantity}
                              autoFocus
                              onBlur={(e) => handleCellBlur(item.id, 'completed_quantity', e.target.value)}
                              onChange={(e) => handleCellChange(item.id, 'completed_quantity', e.target.value)}
                              className="w-20 px-1 py-0.5 text-right font-bold border border-primary rounded bg-white text-slate-800 text-xs focus:outline-none"
                            />
                          ) : (
                            <span className="text-primary-dark">{item.completed_quantity}</span>
                          )}
                        </td>
                        
                        {/* 7. Completed Cost (Calculated) */}
                        <td className="py-3 px-3 text-green-700 text-right font-bold">
                          ${(item.completed_cost || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                        
                        {/* 8. Remaining Qty (Calculated) */}
                        <td className="py-3 px-3 text-slate-500 text-right">
                          {item.remaining_quantity !== undefined ? item.remaining_quantity : item.quantity}
                        </td>
                        
                        {/* 9. Remaining Cost (Calculated) */}
                        <td className="py-3 px-3 text-slate-600 text-right">
                          ${(item.remaining_cost || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                        
                        {/* 10. Worked Details (Inline Editable) */}
                        <td 
                          onDoubleClick={() => isEditable && setEditingCell({ itemId: item.id, field: 'worked_details' })}
                          className={`py-2 px-3 select-none text-slate-700 ${
                            isEditable 
                              ? 'bg-amber-50/20 hover:bg-primary-light/40 border border-transparent hover:border-primary/30 rounded cursor-pointer max-w-[150px] truncate' 
                              : 'bg-slate-50/30 max-w-[150px] truncate'
                          }`}
                          title={item.worked_details || ''}
                        >
                          {editingCell?.itemId === item.id && editingCell?.field === 'worked_details' ? (
                            <input
                              type="text"
                              defaultValue={item.worked_details}
                              autoFocus
                              onBlur={(e) => handleCellBlur(item.id, 'worked_details', e.target.value)}
                              onChange={(e) => handleCellChange(item.id, 'worked_details', e.target.value)}
                              className="w-full px-1.5 py-0.5 border border-primary rounded bg-white text-slate-800 text-xs focus:outline-none"
                            />
                          ) : (
                            item.worked_details || <span className="text-slate-300 italic">Double-click</span>
                          )}
                        </td>
                        
                        {/* 11. Notes (Inline Editable) */}
                        <td 
                          onDoubleClick={() => isEditable && setEditingCell({ itemId: item.id, field: 'notes' })}
                          className={`py-2 px-3 select-none text-slate-500 ${
                            isEditable 
                              ? 'bg-amber-50/20 hover:bg-primary-light/40 border border-transparent hover:border-primary/30 rounded cursor-pointer max-w-[150px] truncate' 
                              : 'bg-slate-50/30 max-w-[150px] truncate'
                          }`}
                          title={item.notes || ''}
                        >
                          {editingCell?.itemId === item.id && editingCell?.field === 'notes' ? (
                            <input
                              type="text"
                              defaultValue={item.notes}
                              autoFocus
                              onBlur={(e) => handleCellBlur(item.id, 'notes', e.target.value)}
                              onChange={(e) => handleCellChange(item.id, 'notes', e.target.value)}
                              className="w-full px-1.5 py-0.5 border border-primary rounded bg-white text-slate-800 text-xs focus:outline-none"
                            />
                          ) : (
                            item.notes || <span className="text-slate-300 italic">Double-click</span>
                          )}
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
          <p className="text-slate-500 text-sm font-semibold">Please select a project from the dropdown above to view or update its BOQ progress.</p>
        </div>
      )}
    </div>
  );
}
