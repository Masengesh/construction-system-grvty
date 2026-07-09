'use client';

import { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import { MODULE_CONFIG } from '@/lib/moduleConfig';

const inputClass =
  'w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all';

export default function ModuleForm({ module, initialData, projects, onClose, onSaved }) {
  const config = MODULE_CONFIG[module];
  const [formData, setFormData] = useState({});
  const [projectId, setProjectId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const isEditing = !!initialData?.id;

  // Pre-fill form on edit
  useEffect(() => {
    if (initialData) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormData({ ...initialData });
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setProjectId(initialData.project_id || '');
    } else {
      const defaults = {};
      config.fields.forEach((f) => { defaults[f.key] = ''; });
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormData(defaults);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setProjectId('');
    }
  }, [initialData, module, config.fields]);

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    // Validate required fields
    for (const field of config.fields) {
      if (field.required && !formData[field.key]?.toString().trim()) {
        setError(`"${field.label}" is required.`);
        setSaving(false);
        return;
      }
    }

    const payload = { ...formData };
    if (projectId) payload.project_id = projectId;

    try {
      const url = isEditing
        ? `/api/modules/${module}?id=${initialData.id}`
        : `/api/modules/${module}`;
      const method = isEditing ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed.');

      onSaved(data.record);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!config) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white rounded-t-2xl">
          <h2 className="text-lg font-bold text-slate-900">
            {isEditing ? `Edit ${config.label}` : `New ${config.label}`}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-xs font-semibold rounded">
              {error}
            </div>
          )}

          {/* Project selector (if projects list provided and module is not 'projects') */}
          {module !== 'projects' && projects && projects.length > 0 && (
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Linked Project
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className={inputClass}
              >
                <option value="">— Select a Project —</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Dynamic fields */}
          {config.fields.map((field) => (
            <div key={field.key}>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                {field.label}
                {field.required && <span className="text-red-500 ml-0.5">*</span>}
              </label>

              {field.type === 'textarea' ? (
                <textarea
                  rows={3}
                  value={formData[field.key] || ''}
                  onChange={(e) => handleChange(field.key, e.target.value)}
                  className={`${inputClass} resize-none`}
                  placeholder={field.label}
                />
              ) : field.type === 'select' ? (
                <select
                  value={formData[field.key] || ''}
                  onChange={(e) => handleChange(field.key, e.target.value)}
                  className={inputClass}
                >
                  <option value="">— Select —</option>
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.type}
                  value={formData[field.key] || ''}
                  onChange={(e) => handleChange(field.key, e.target.value)}
                  className={inputClass}
                  placeholder={field.label}
                  step={field.type === 'number' ? 'any' : undefined}
                />
              )}
            </div>
          ))}

          {/* Footer buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 rounded-xl bg-primary hover:bg-primary-dark text-slate-950 font-bold text-sm transition disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
            >
              {saving ? (
                <><Loader2 className="w-4 h-4 animate-spin" />Saving...</>
              ) : (
                isEditing ? 'Save Changes' : 'Create Record'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
