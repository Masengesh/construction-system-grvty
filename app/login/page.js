"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Building2, Shield, User, Eye, EyeOff, Loader2, ArrowLeft } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Dynamic role determination based on URL query param: ?role=admin or ?role=client
  const queryRole = searchParams.get("role") || "client";
  const redirectPath = searchParams.get("redirect");

  const [role, setRole] = useState(queryRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRole(queryRole);
    setError("");
  }, [queryRole]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }

      // Successful login
      // Redirect based on the authenticated user's role
      const userRole = data.user.role;

      if (redirectPath) {
        router.push(redirectPath);
      } else {
        if (userRole === "admin") {
          router.push("/admin/dashboard");
        } else if (userRole === "sub-admin") {
          router.push("/subadmin/dashboard");
        } else {
          router.push("/client/dashboard");
        }
      }
      
      router.refresh();
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const isAdminPortal = role === "admin";

  return (
    <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-slate-100 transition-all duration-300">
      
      {/* Branding */}
      <div className="flex flex-col items-center mb-6 text-center">
        <Link href="/" className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-primary-light rounded-lg text-primary-dark">
            <Building2 className="w-6 h-6 stroke-[2.5]" />
          </div>
          <span className="font-extrabold text-lg text-slate-900 tracking-tight">
            HASHI<span className="text-primary font-black">HIVE</span>
          </span>
        </Link>
        
        {/* Dynamic Header */}
        <div className="flex items-center gap-2 px-3 py-1 bg-slate-50 border border-slate-100 rounded-full text-xs font-semibold text-slate-600 mb-2">
          {isAdminPortal ? (
            <>
              <Shield className="w-3.5 h-3.5 text-red-500" />
              <span>Admin Portal Access</span>
            </>
          ) : (
            <>
              <User className="w-3.5 h-3.5 text-primary-dark" />
              <span>Client Portal Access</span>
            </>
          )}
        </div>
        <h2 className="text-2xl font-bold text-slate-900">
          Sign In
        </h2>
        <p className="text-slate-400 text-xs mt-1">
          {isAdminPortal 
            ? "Enter administrator or sub-admin credentials" 
            : "Access your client profile and invoices"}
        </p>
      </div>

      {/* Errors */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 rounded text-red-700 text-xs font-medium">
          {error}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
            Email Address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
            placeholder="name@company.com"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all pr-10"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 rounded-xl text-slate-950 font-bold bg-primary hover:bg-primary-dark disabled:bg-slate-200 disabled:text-slate-400 shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Verifying...</span>
            </>
          ) : (
            <span>Log In</span>
          )}
        </button>
      </form>

      {/* Switch portals & Register links */}
      <div className="mt-6 border-t border-slate-100 pt-4 flex flex-col items-center gap-2.5 text-xs font-medium text-slate-500">
        
        {!isAdminPortal && (
          <Link href="/register" className="text-primary-dark font-semibold hover:underline">
            Don&apos;t have a client account? Register here
          </Link>
        )}

        {isAdminPortal ? (
          <Link href="/login?role=client" className="hover:text-primary-dark hover:underline">
            Are you a client? Enter Client Area
          </Link>
        ) : (
          <Link href="/login?role=admin" className="hover:text-primary-dark hover:underline">
            Are you an administrator? Enter Admin Panel
          </Link>
        )}

        <Link href="/" className="flex items-center gap-1 hover:text-primary-dark hover:underline mt-2 text-slate-400">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Homepage</span>
        </Link>
      </div>

    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Suspense fallback={
        <div className="flex flex-col items-center justify-center">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
          <p className="text-slate-500 text-sm mt-2">Loading authentication portal...</p>
        </div>
      }>
        <LoginForm />
      </Suspense>
    </div>
  );
}
