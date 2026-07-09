'use client';

import { useState, useEffect } from 'react';
import { 
  Upload, FileSpreadsheet, Loader2, Users, UserPlus, UserMinus, Check, X, 
  ChevronRight, AlertCircle, CheckCircle2, RefreshCw, BarChart2, Info
} from 'lucide-react';
import * as XLSX from 'xlsx';

export default function BOQAdminView({ projects, user, refreshCache }) {
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [activeTab, setActiveTab] = useState('assignments'); // 'assignments' | 'upload' | 'review' | 'view'
  
  // Data lists
  const [boqItems, setBoqItems] = useState([]);
  const [loadingBoq, setLoadingBoq] = useState(false);
  const [subAdmins, setSubAdmins] = useState([]);
  const [loadingSubAdmins, setLoadingSubAdmins] = useState(false);
  const [assignedSubAdmins, setAssignedSubAdmins] = useState([]);
  const [loadingAssignments, setLoadingAssignments] = useState(false);
  
  // Pending review state
  const [pendingUpdate, setPendingUpdate] = useState(null);
  const [loadingReview, setLoadingReview] = useState(false);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  
  // Excel upload states
  const [parsedItems, setParsedItems] = useState([]);
  const [fileName, setFileName] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploadingBoq, setUploadingBoq] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState('');

  // 1. Fetch BOQ Items & Assignments & Submissions when project changes
  useEffect(() => {
    if (!selectedProjectId) {
      setBoqItems([]);
      setAssignedSubAdmins([]);
      setPendingUpdate(null);
      return;
    }
    
    fetchProjectBOQ();
    fetchAssignments();
    fetchPendingReview();
    
    // Clear upload state
    setParsedItems([]);
    setFileName('');
    setUploadError('');
    setUploadSuccess('');
  }, [selectedProjectId]);

  // Fetch all registered sub-admins once on mount
  useEffect(() => {
    fetchSubAdmins();
  }, []);

  const fetchSubAdmins = async () => {
    setLoadingSubAdmins(true);
    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        // Filter users who are sub-admins
        setSubAdmins((data.users || []).filter(u => u.role === 'sub-admin'));
      }
    } catch (err) {
      console.error('Failed to fetch sub-admins:', err);
    } finally {
      setLoadingSubAdmins(false);
    }
  };

  const fetchProjectBOQ = async () => {
    setLoadingBoq(true);
    try {
      const res = await fetch(`/api/modules/boq`);
      if (res.ok) {
        const data = await res.json();
        // Filter locally by project
        const projectItems = (data.records || []).filter(item => item.project_id === selectedProjectId);
        setBoqItems(projectItems);
      }
    } catch (err) {
      console.error('Error fetching BOQ items:', err);
    } finally {
      setLoadingBoq(false);
    }
  };

  const fetchAssignments = async () => {
    setLoadingAssignments(true);
    try {
      const res = await fetch(`/api/projects/assign?project_id=${selectedProjectId}`);
      if (res.ok) {
        const data = await res.json();
        setAssignedSubAdmins(data.assignments || []);
      }
    } catch (err) {
      console.error('Error fetching assignments:', err);
    } finally {
      setLoadingAssignments(false);
    }
  };

  const fetchPendingReview = async () => {
    setLoadingReview(true);
    try {
      const res = await fetch(`/api/boq/updates?project_id=${selectedProjectId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.activeUpdate && data.activeUpdate.status === 'pending_approval') {
          setPendingUpdate(data);
        } else {
          setPendingUpdate(null);
        }
      }
    } catch (err) {
      console.error('Error fetching pending review:', err);
    } finally {
      setLoadingReview(false);
    }
  };

  // 2. Project Assignment Handlers
  const handleAssignSubAdmin = async (subAdminId) => {
    try {
      const res = await fetch('/api/projects/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_id: selectedProjectId, sub_admin_id: subAdminId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to assign sub-admin.');
      
      fetchAssignments();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUnassignSubAdmin = async (assignmentId) => {
    try {
      const res = await fetch(`/api/projects/assign?id=${assignmentId}`, {
        method: 'DELETE'
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to remove assignment.');
      }
      
      fetchAssignments();
    } catch (err) {
      alert(err.message);
    }
  };

  // 3. Excel Parsing & Upload handlers
  const handleExcelUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setFileName(file.name);
    setUploadError('');
    setUploadSuccess('');
    
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const sheetData = XLSX.utils.sheet_to_json(ws, { header: 1 });
        
        if (sheetData.length < 2) {
          throw new Error('Spreadsheet has no readable data rows.');
        }

        // Search for header row
        let headerRowIndex = 0;
        for (let i = 0; i < Math.min(sheetData.length, 12); i++) {
          const row = sheetData[i];
          if (row && row.some(cell => typeof cell === 'string' && 
             (cell.toLowerCase().includes('item') || 
              cell.toLowerCase().includes('qty') || 
              cell.toLowerCase().includes('quantity') ||
              cell.toLowerCase().includes('unit')))) {
            headerRowIndex = i;
            break;
          }
        }

        // Ensure we have a valid header row
        if (headerRowIndex >= sheetData.length || !sheetData[headerRowIndex]) {
          throw new Error('Header row not found in the uploaded spreadsheet.');
        }

        const headers = (sheetData[headerRowIndex] || []).map(h => {
          // Ensure each header cell is a string; fallback to empty string for undefined/null
          return typeof h === 'string' ? h.trim().toLowerCase() : '';
        });
        const nameIdx = headers.findIndex(h => h.includes('name') || h.includes('item') || h.includes('description') || h.includes('particulars'));
        const qtyIdx = headers.findIndex(h => h.includes('qty') || h.includes('quant') || h.includes('volume') || h.includes('amount of work'));
        const unitIdx = headers.findIndex(h => h.includes('unit'));
        const rateIdx = headers.findIndex(h => h.includes('rate') || h.includes('price') || h.includes('unit cost'));

        if (nameIdx === -1) {
          throw new Error('Could not find column for Item Name. Please make sure the header row is clearly labeled.');
        }

        const items = [];
        for (let i = headerRowIndex + 1; i < sheetData.length; i++) {
          const row = sheetData[i];
          if (!row || row.length === 0 || !row[nameIdx]) continue;
          
          const item_name = String(row[nameIdx]).trim();
          const quantity = qtyIdx !== -1 ? parseFloat(row[qtyIdx] || 0) : 1;
          const unit = unitIdx !== -1 ? String(row[unitIdx] || '—').trim() : '—';
          const unit_rate = rateIdx !== -1 ? parseFloat(row[rateIdx] || 0) : 0;
          
          items.push({
            item_name,
            quantity,
            unit,
            unit_rate,
            total_amount: quantity * unit_rate
          });
        }

        if (items.length === 0) {
          throw new Error('No items parsed from spreadsheet. Ensure it is populated.');
        }

        setParsedItems(items);
      } catch (err) {
        console.error(err);
        setUploadError(err.message || 'Error parsing spreadsheet.');
        setParsedItems([]);
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleConfirmImport = async () => {
    if (parsedItems.length === 0) return;
    setUploadingBoq(true);
    setUploadError('');
    setUploadSuccess('');
    
    try {
      const res = await fetch('/api/boq/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: selectedProjectId,
          items: parsedItems
        })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Failed to save imported BOQ.');
      
      setUploadSuccess(`Success! Uploaded ${data.records.length} items to the BOQ baseline.`);
      setParsedItems([]);
      setFileName('');
      fetchProjectBOQ();
      if (refreshCache) refreshCache();
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploadingBoq(false);
    }
  };

  // 4. Admin Review Actions
  const handleReview = async (status) => {
    if (!pendingUpdate) return;
    setSubmittingReview(true);
    
    try {
      const res = await fetch('/api/boq/review', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boq_update_id: pendingUpdate.activeUpdate.id,
          status,
          admin_comment: reviewComment
        })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Failed to submit review.');
      
      alert(`BOQ update submission has been ${status}.`);
      setPendingUpdate(null);
      setReviewComment('');
      fetchProjectBOQ();
      if (refreshCache) refreshCache();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  return (
    <div className="space-y-6">
      {/* Top Selector Panel */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-black text-slate-900">Select Project BOQ</h2>
          <p className="text-xs text-slate-500">Upload BOQ baselines, assign managers, and review submitted site progress.</p>
        </div>
        <div className="min-w-[280px]">
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          >
            <option value="">— Choose Active Project —</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>

      {selectedProjectId ? (
        <div className="space-y-6">
          {/* Tabs Menu */}
          <div className="flex border-b border-slate-200 gap-6">
            {[
              { id: 'assignments', label: 'Assign Sub-Admins', icon: Users },
              { id: 'upload', label: 'Upload BOQ File', icon: Upload },
              { id: 'review', label: 'Review Submissions', icon: AlertCircle, badge: pendingUpdate ? 'Pending' : null },
              { id: 'view', label: 'Current BOQ Baseline', icon: FileSpreadsheet },
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 pb-4 text-sm font-bold border-b-2 transition-all cursor-pointer ${
                    isActive 
                      ? 'border-primary text-slate-950 font-black' 
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span className="ml-1 px-2 py-0.5 bg-red-100 text-red-600 rounded-full text-[10px] font-black uppercase tracking-wider animate-pulse">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* TAB 1: ASSIGN SUB-ADMINS */}
          {activeTab === 'assignments' && (
            <div className="grid md:grid-cols-2 gap-6">
              {/* Registered Staff List */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                <h3 className="text-sm font-black text-slate-900 border-b border-slate-100 pb-3">Available Project Managers (Sub-Admins)</h3>
                
                {loadingSubAdmins ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                ) : subAdmins.length === 0 ? (
                  <p className="text-xs text-slate-400 font-semibold py-4 text-center">No Sub-Admins found. Please register some in the Overview panel.</p>
                ) : (
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {subAdmins.map(staff => {
                      const isAssigned = assignedSubAdmins.some(a => a.sub_admin_id === staff.id);
                      return (
                        <div key={staff.id} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl hover:border-primary/30 transition-all">
                          <div>
                            <p className="text-sm font-bold text-slate-800">{staff.name}</p>
                            <p className="text-xs text-slate-400">{staff.email}</p>
                          </div>
                          {isAssigned ? (
                            <span className="px-2.5 py-1 bg-green-50 text-green-700 border border-green-100 rounded-lg text-xs font-bold flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Assigned
                            </span>
                          ) : (
                            <button
                              onClick={() => handleAssignSubAdmin(staff.id)}
                              className="px-2.5 py-1.5 bg-primary hover:bg-primary-dark text-slate-950 rounded-lg text-xs font-bold flex items-center gap-1 transition shadow-sm hover:shadow cursor-pointer"
                            >
                              <UserPlus className="w-3.5 h-3.5" /> Assign
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Assigned Staff List */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                <h3 className="text-sm font-black text-slate-900 border-b border-slate-100 pb-3">Assigned to this Project ({selectedProject?.name})</h3>

                {loadingAssignments ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                ) : assignedSubAdmins.length === 0 ? (
                  <div className="flex flex-col items-center justify-center text-center py-10 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                    <Users className="w-8 h-8 text-slate-300 mb-2" />
                    <p className="text-xs text-slate-400 font-semibold">No managers assigned to this project yet.</p>
                    <p className="text-[10px] text-slate-300 mt-0.5">Assigned sub-admins will be able to file site progress updates.</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {assignedSubAdmins.map(assign => (
                      <div key={assign.id} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl">
                        <div>
                          <p className="text-sm font-bold text-slate-800">{assign.users?.name || 'Unknown Staff'}</p>
                          <p className="text-xs text-slate-400">{assign.users?.email || '—'}</p>
                        </div>
                        <button
                          onClick={() => handleUnassignSubAdmin(assign.id)}
                          className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-bold transition cursor-pointer"
                          title="Remove assignment"
                        >
                          <UserMinus className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: UPLOAD BOQ FILE */}
          {activeTab === 'upload' && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
                <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-primary rounded-2xl p-10 bg-slate-50/50 hover:bg-slate-50 transition-all text-center relative">
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleExcelUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <Upload className="w-12 h-12 text-slate-300 mb-3" />
                  <p className="text-sm font-bold text-slate-700">Drag and drop BOQ file here, or click to browse</p>
                  <p className="text-xs text-slate-400 mt-1">Supports Excel (.xlsx, .xls) and CSV (.csv)</p>
                  {fileName && (
                    <div className="mt-4 px-3 py-1 bg-primary-light text-primary-dark font-semibold text-xs rounded-full border border-primary/20 flex items-center gap-1.5">
                      <FileSpreadsheet className="w-3.5 h-3.5" /> {fileName}
                    </div>
                  )}
                </div>

                {uploadError && (
                  <div className="p-3.5 bg-red-50 border-l-4 border-red-500 text-red-700 text-xs font-semibold rounded-lg flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {uploadSuccess && (
                  <div className="p-3.5 bg-green-50 border-l-4 border-green-500 text-green-700 text-xs font-semibold rounded-lg flex items-start gap-2 animate-bounce">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{uploadSuccess}</span>
                  </div>
                )}

                {/* Import Confirmation */}
                {parsedItems.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                      <div>
                        <h4 className="text-sm font-black text-slate-800">Parsed Spreadsheet Preview</h4>
                        <p className="text-xs text-slate-400 font-semibold">{parsedItems.length} items parsed. Review below before importing.</p>
                      </div>
                      <button
                        onClick={handleConfirmImport}
                        disabled={uploadingBoq}
                        className="px-6 py-3 bg-primary hover:bg-primary-dark text-slate-950 font-bold rounded-xl text-sm shadow-md hover:shadow-lg transition flex items-center gap-1.5 cursor-pointer"
                      >
                        {uploadingBoq ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <Check className="w-4 h-4" /> Import BOQ items
                          </>
                        )}
                      </button>
                    </div>

                    <div className="overflow-x-auto border border-slate-100 rounded-xl max-h-[300px]">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-50 sticky top-0">
                          <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase">
                            <th className="py-2.5 px-3">Item Name</th>
                            <th className="py-2.5 px-3 text-center">Unit</th>
                            <th className="py-2.5 px-3 text-right">Quantity</th>
                            <th className="py-2.5 px-3 text-right">Rate</th>
                            <th className="py-2.5 px-3 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 font-medium">
                          {parsedItems.map((item, index) => (
                            <tr key={index} className="hover:bg-slate-50">
                              <td className="py-2 px-3 text-slate-700 font-bold">{item.item_name}</td>
                              <td className="py-2 px-3 text-slate-500 text-center">{item.unit}</td>
                              <td className="py-2 px-3 text-slate-500 text-right">{item.quantity.toLocaleString()}</td>
                              <td className="py-2 px-3 text-slate-500 text-right">${item.unit_rate.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                              <td className="py-2 px-3 text-slate-800 text-right font-bold">${item.total_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: REVIEW SUBMISSIONS */}
          {activeTab === 'review' && (
            <div className="space-y-6">
              {loadingReview ? (
                <div className="flex flex-col items-center justify-center py-16 bg-white border border-slate-100 rounded-2xl">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : !pendingUpdate ? (
                <div className="text-center py-16 bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center">
                  <CheckCircle2 className="w-10 h-10 text-green-500 mb-2" />
                  <p className="text-slate-500 text-sm font-semibold">All caught up! No pending BOQ submissions for review.</p>
                  <p className="text-slate-400 text-xs mt-1">Assignments can keep working on drafts.</p>
                </div>
              ) : (
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
                  {/* Submission Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-4">
                    <div>
                      <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                        <span>BOQ Progress Submission</span>
                        <span className="px-2.5 py-0.5 bg-amber-100 text-amber-700 rounded-full text-[10px] font-black uppercase tracking-wider">
                          v{pendingUpdate.activeUpdate.version} Pending
                        </span>
                      </h3>
                      <p className="text-xs text-slate-400 font-semibold mt-1">
                        Filed on {new Date(pendingUpdate.activeUpdate.updated_at).toLocaleString()}
                      </p>
                    </div>
                    
                    {/* Action Bar */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleReview('approved')}
                        disabled={submittingReview}
                        className="px-4 py-2.5 bg-green-500 hover:bg-green-600 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition shadow-sm"
                      >
                        {submittingReview ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                        <span>Approve Submission</span>
                      </button>
                      <button
                        onClick={() => handleReview('rejected')}
                        disabled={submittingReview}
                        className="px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition shadow-sm"
                      >
                        {submittingReview ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>

                  {/* Admin Comment Input */}
                  <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-2">
                    <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider">Review Comments / Notes</label>
                    <textarea
                      rows={2}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Add reviewer comments (especially when rejecting)..."
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-none"
                    />
                  </div>

                  {/* Comparisons Table */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-black text-slate-800">Proposed Progress Changes</h4>
                    <div className="overflow-x-auto border border-slate-100 rounded-xl">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase">
                            <th className="py-2.5 px-3">Item Name</th>
                            <th className="py-2.5 px-3 text-right">Unit Rate</th>
                            <th className="py-2.5 px-3 text-right">Scope Qty</th>
                            <th className="py-2.5 px-3 text-right">Completed Qty</th>
                            <th className="py-2.5 px-3 text-right">Completed Cost</th>
                            <th className="py-2.5 px-3 text-right">Remaining Cost</th>
                            <th className="py-2.5 px-3">Worked Details / notes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 font-medium">
                          {pendingUpdate.items.map((item) => (
                            <tr key={item.id} className="hover:bg-slate-50">
                              <td className="py-3 px-3 text-slate-700 font-bold">{item.item_name}</td>
                              <td className="py-3 px-3 text-slate-500 text-right">${item.unit_rate.toLocaleString()}</td>
                              <td className="py-3 px-3 text-slate-500 text-right">{item.quantity.toLocaleString()}</td>
                              <td className="py-3 px-3 text-slate-800 text-right font-black bg-amber-50/40">
                                {item.completed_quantity}
                              </td>
                              <td className="py-3 px-3 text-slate-800 text-right font-bold">
                                ${item.completed_cost.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                              </td>
                              <td className="py-3 px-3 text-slate-500 text-right">
                                ${item.remaining_cost.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                              </td>
                              <td className="py-3 px-3 text-slate-600 max-w-[200px] truncate" title={item.worked_details || item.notes}>
                                {item.worked_details ? (
                                  <div>
                                    <span className="font-bold text-[10px] text-slate-400 block uppercase">Worked:</span>
                                    <span>{item.worked_details}</span>
                                  </div>
                                ) : null}
                                {item.notes ? (
                                  <div className="mt-0.5 italic text-[10px] text-slate-500">
                                    Notes: {item.notes}
                                  </div>
                                ) : null}
                                {!item.worked_details && !item.notes ? '—' : null}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: VIEW CURRENT BASELINE */}
          {activeTab === 'view' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-black text-slate-900">Current Project BOQ ({selectedProject?.name})</h3>
                <button
                  onClick={fetchProjectBOQ}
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
              ) : boqItems.length === 0 ? (
                <div className="text-center py-16 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <FileSpreadsheet className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-slate-400 text-sm font-semibold">No BOQ uploaded yet for this project.</p>
                  <p className="text-slate-300 text-xs mt-1">Use the &quot;Upload BOQ File&quot; tab to import an Excel sheet.</p>
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-100 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50">
                      <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase">
                        <th className="py-2.5 px-3">Item Name</th>
                        <th className="py-2.5 px-3 text-center">Unit</th>
                        <th className="py-2.5 px-3 text-right">Quantity</th>
                        <th className="py-2.5 px-3 text-right">Rate</th>
                        <th className="py-2.5 px-3 text-right">Total Cost</th>
                        <th className="py-2.5 px-3 text-right">Completed Qty</th>
                        <th className="py-2.5 px-3 text-right">Completed Cost</th>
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
                          <td className="py-2.5 px-3 text-slate-800 text-right font-bold">${item.total_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                          <td className="py-2.5 px-3 text-green-700 text-right font-black">{item.completed_quantity || 0}</td>
                          <td className="py-2.5 px-3 text-green-700 text-right font-bold">${(item.completed_cost || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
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
          )}
        </div>
      ) : (
        <div className="bg-white p-12 text-center border border-slate-100 rounded-2xl shadow-sm">
          <Info className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 text-sm font-semibold">Please select a project from the dropdown above to manage its BOQ workflow.</p>
        </div>
      )}
    </div>
  );
}
