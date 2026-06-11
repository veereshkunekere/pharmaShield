import React, { useState } from "react";
import { useAuth } from "./AuthContext.jsx";
import { useNavigate, useLocation } from "react-router-dom";
import { 
  ShieldAlert, 
  Mail, 
  Lock, 
  User, 
  Building2, 
  ChevronRight, 
  Sparkles, 
  HelpCircle,
  Activity
} from "lucide-react";
import { z } from "zod";

const authSchema = z.object({
  email: z.string().email("Please provide a valid corporate email address"),
  password: z.string().min(2, "Password credentials must contain at least 2 characters"),
  name: z.string().optional(),
  role: z.enum(["admin", "manufacturer","user"]).optional()
});

export default function AuthView() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isLogin, setIsLogin] = useState(
  location.pathname === "/login"
);;

  // Form State
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("user"); // Default to admin for registration

  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);

  // Read location state for protected route redirections
  const from = location.state?.from?.pathname || "/";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setErrors({});
    setLoading(true);

    try {
      // Validate schema
      authSchema.parse({ email, password, name: isLogin ? undefined : name, role: isLogin ? undefined : role });

      if (isLogin) {
        await login({ email, password });
      } else {
        await register({ name, email, password, role });
      }
      // Successful registration/login redirects safely
     const loggedInUser = await login({
  email,
  password
});

if (loggedInUser.role === "admin") {
  navigate("/");
}
else if (loggedInUser.role === "manufacturer") {
  navigate("/medicines");
}
else {
  navigate("/scan");
}

    } catch (err) {
      if (err instanceof z.ZodError) {
        const fieldErrors = {};
        err.issues.forEach(e => {
          if (e.path[0]) {
            fieldErrors[e.path[0]] = e.message;
          }
        });
        setErrors(fieldErrors);
      } else {
        setAuthError(err || "Authentication credentials validation failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-6 px-4">
      {/* Background radial highlight decoration */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-cyan-500/5 rounded-full blur-3xl pointer-events-none"></div>
      
      <div className="glass-card rounded-2xl w-full max-w-md overflow-hidden relative shadow-2xl p-6 md:p-8 space-y-6">
        
        {/* Brand alignment */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-gradient-to-tr from-cyan-500/15 to-sky-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20 rounded-full flex items-center justify-center mx-auto shadow-md">
            <Activity className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h3 className="font-sans font-bold text-slate-805 dark:text-white text-lg tracking-tight">
              {isLogin ? "Authenticate Credentials" : "Initialize Supply-Link Access"}
            </h3>
            <p className="text-xs text-slate-450 mt-1 max-w-xs mx-auto leading-normal">
              Join the cryptographically secured PharmaShield fake medicine detection platform.
            </p>
          </div>
        </div>

        {/* Sandbox credentials reminder highlight */}
        <div className="p-3 bg-cyan-500/5 dark:bg-slate-900/30 rounded-xl border border-cyan-500/10 text-[10px] text-slate-500 leading-normal" id="auth-sandbox-tips">
          <p className="font-bold text-slate-705 dark:text-slate-350">Pre-seeded Test Credentials:</p>
          <div className="mt-1 font-mono flex flex-col gap-0.5">
            <div>Admin: <span className="font-bold">admin@pharmashield.com</span> / Password: <span className="font-bold">admin</span></div>
            <div>Mfg: <span className="font-bold">mfg@pfizer.com</span> / Password: <span className="font-bold">pfizer</span></div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 font-sans">
          {/* Email */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 px-0.5">Corporate Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-450" />
              <input
                type="email"
                placeholder="you@corporate.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-sm pl-9 pr-3 py-2 border border-slate-201 dark:border-slate-800 bg-white/40 dark:bg-slate-950 text-slate-850 dark:text-white rounded-lg focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>
            {errors.email && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.email}</p>}
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 px-0.5">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-450" />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-sm pl-9 pr-3 py-2 border border-slate-201 dark:border-slate-800 bg-white/40 dark:bg-slate-950 text-slate-855 dark:text-white rounded-lg focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>
            {errors.password && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.password}</p>}
          </div>

          {/* Registration specific fields */}
          {!isLogin && (
            <div className="space-y-4 pt-1 animate-fade-in" id="register-fields">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 px-0.5">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-450" />
                  <input
                    type="text"
                    placeholder="Dr. Alexander Flemming"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full text-sm pl-9 pr-3 py-2 border border-slate-201 dark:border-slate-800 bg-white/40 dark:bg-slate-950 text-slate-850 dark:text-white rounded-lg focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>
              </div>

              {/* Role selection dropdown */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 px-0.5">Assigned Agency Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-201 dark:border-slate-800 bg-white/40 dark:bg-slate-950 text-slate-850 dark:text-white focus:outline-none bg-slate-50 dark:bg-slate-950"
                >
                  <option value="admin">System Auditor / Government Inspector</option>
                  <option value="manufacturer">Pharma Manufacturer logistics</option>
                  <option value="user">General User / Consumer</option>
                </select>
              </div>
            </div>
          )}

          {authError && <p className="text-xs text-rose-500 font-medium bg-rose-500/5 p-2 rounded-lg border border-rose-500/10 text-center">{authError}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-600 hover:to-sky-600 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
          >
            {loading ? (
              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : null}
            <span>{isLogin ? "Authenticate Access" : "Configure Account"}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center pt-2 border-t border-slate-100 dark:border-slate-850/40">
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setAuthError("");
              setErrors({});
            }}
            className="text-xs font-semibold text-cyan-605 dark:text-cyan-400 hover:underline cursor-pointer"
          >
            {isLogin 
              ? "Need a corporate verification link? Register facility" 
              : "Already have validation credentials? Sign In"
            }
          </button>
        </div>

      </div>
    </div>
  );
}
