'use client';

import { Building2, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function Navbar({ user, roleLabel, roleColor }) {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/');
      router.refresh();
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  const roleStyles = {
    admin: 'bg-red-50 border-red-100 text-red-600',
    subadmin: 'bg-purple-50 border-purple-100 text-purple-600',
    client: 'bg-sky-50 border-sky-200 text-sky-700',
  };

  return (
    <header className="bg-white border-b border-slate-100 py-3 px-6 shadow-sm z-30 sticky top-0">
      <div className="flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-sky-100 rounded-lg text-sky-600">
            <Building2 className="w-5 h-5 stroke-[2.5]" />
          </div>
          <span className="font-extrabold text-base text-slate-900 tracking-tight hidden sm:block">
            HASHI<span className="text-sky-500 font-black">HIVE</span>
          </span>
          {roleLabel && (
            <span
              className={`ml-2 px-2.5 py-0.5 border rounded text-xs font-bold uppercase ${roleStyles[roleColor] || roleStyles.client}`}
            >
              {roleLabel}
            </span>
          )}
        </div>

        {/* User + Logout */}
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-slate-800 leading-none">{user?.name}</p>
            <p className="text-xs text-slate-400 mt-0.5">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 py-2 px-3 rounded-lg bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-500 text-xs font-semibold transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
