'use client';

import {
  Building2, CheckSquare, FileText, Ruler, Users, Package,
  ShoppingCart, ShieldCheck, DollarSign, BarChart2, LayoutDashboard,
  ChevronRight,
} from 'lucide-react';

const ICON_MAP = {
  Building2, CheckSquare, FileText, Ruler, Users, Package,
  ShoppingCart, ShieldCheck, DollarSign, BarChart2,
};

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard, color: 'text-slate-500' },
  { key: 'projects', label: 'Projects', icon: Building2, color: 'text-sky-500' },
  { key: 'tasks', label: 'Tasks', icon: CheckSquare, color: 'text-violet-500' },
  { key: 'boq', label: 'BOQ', icon: FileText, color: 'text-amber-500' },
  { key: 'measurements', label: 'Measurements', icon: Ruler, color: 'text-teal-500' },
  { key: 'labor', label: 'Labor', icon: Users, color: 'text-orange-500' },
  { key: 'resources', label: 'Resources', icon: Package, color: 'text-indigo-500' },
  { key: 'procurement', label: 'Procurement', icon: ShoppingCart, color: 'text-rose-500' },
  { key: 'quality', label: 'Quality', icon: ShieldCheck, color: 'text-green-500' },
  { key: 'finance', label: 'Finance', icon: DollarSign, color: 'text-emerald-500' },
  { key: 'reports', label: 'Reports', icon: BarChart2, color: 'text-cyan-500' },
];

export default function Sidebar({ activeModule, setActiveModule, role }) {
  return (
    <aside className="w-60 shrink-0 bg-white border-r border-slate-100 flex flex-col h-full overflow-y-auto">
      {/* Section Label */}
      <div className="px-4 pt-6 pb-2">
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
          Navigation
        </p>
      </div>

      <nav className="flex-1 px-2 pb-6 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.key;
          return (
            <button
              key={item.key}
              onClick={() => setActiveModule(item.key)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer group ${
                isActive
                  ? 'bg-primary-light text-primary-dark shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${isActive ? 'text-primary' : item.color} transition-colors`}
              />
              <span className="flex-1 text-left">{item.label}</span>
              {isActive && (
                <ChevronRight className="w-3 h-3 text-primary-dark" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Role Tag */}
      <div className="px-4 pb-5">
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Logged in as</p>
          <p className="text-sm font-black text-slate-700 mt-0.5 capitalize">{role}</p>
        </div>
      </div>
    </aside>
  );
}
