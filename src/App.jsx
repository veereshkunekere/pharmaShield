import React from "react";
import { 
  BrowserRouter, 
  Routes, 
  Route, 
  NavLink, 
  useNavigate, 
  useLocation,
  Navigate 
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, useTheme } from "./components/ThemeContext";
import { AuthProvider, useAuth } from "./components/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

// Views importing
import DashboardView from "./components/DashboardView";
import ManufacturersView from "./components/ManufacturersView";
import MedicinesView from "./components/MedicinesView";
import QRGeneratorView from "./components/QRGeneratorView";
import VerificationScanningView from "./components/VerificationScanningView";
import ReportingView from "./components/ReportingView";
import AuthView from "./components/AuthView";

// Icons importing
import { 
  Activity, 
  Building2, 
  Pill, 
  QrCode, 
  SmartphoneNfc, 
  AlertOctagon, 
  Sun, 
  Moon, 
  User, 
  LogOut, 
  UserCheck, 
  ShieldCheck,
  AlignJustify,
  X
} from "lucide-react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1
    }
  }
});

// App Layout Shell Wrapper
function MainLayout() {
  const { toggleTheme, theme } = useTheme();
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleClickLogo = () => {
   if (user?.role === "admin") {
  navigate("/");
} else if (user?.role === "manufacturer") {
  navigate("/medicines");
} else {
  navigate("/scan");
}
  };

  // Helper function to switch tab within the Scanner for Safety Reports redirection
  const handleSwitchTab = (tabName) => {
    navigate(`/${tabName}`);
  };

  const role = user?.role;

  return (
    <div className="min-h-screen bg-[#fcfdff] dark:bg-[#0a0a0c] text-slate-900 dark:text-slate-105 bg-grid-mesh relative flex flex-col justify-between transition-colors duration-300 overflow-x-hidden">
      
      {/* Background Ambient Blobs */}
      <div className="absolute top-[-100px] left-[-100px] w-[400px] h-[400px] bg-cyan-500/10 dark:bg-cyan-500/15 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-50px] right-[-50px] w-[500px] h-[500px] bg-purple-600/10 dark:bg-purple-600/15 rounded-full blur-[150px] pointer-events-none"></div>
      <div className="absolute top-[20%] right-[10%] w-[300px] h-[300px] bg-emerald-500/5 dark:bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none"></div>

      {/* Glass Navigation Header */}
      <header className="sticky top-0 z-40 w-full glass border-b border-white/10 dark:border-slate-800/20 shadow-sm" id="main-navigation-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-2 cursor-pointer" onClick={handleClickLogo}>
            <div className="p-2 bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 rounded-xl flex items-center justify-center border border-cyan-500/20">
              <ShieldCheck className="w-5 h-5 shrink-0 animate-pulse" />
            </div>
            <div>
              <h1 className="text-md sm:text-lg font-extrabold tracking-tight bg-gradient-to-r from-slate-900 via-slate-800 to-cyan-500 dark:from-white dark:via-slate-100 dark:to-cyan-400 bg-clip-text text-transparent">
                PharmaShield
              </h1>
              <p className="text-[9px] font-mono tracking-widest text-slate-400 leading-none">REGULATE & VERIFY</p>
            </div>
          </div>

          {/* Desktop Navigation links */}
         {isAuthenticated &&  <nav className="hidden lg:flex items-center gap-1.5 text-xs font-bold" id="desktop-links">
            {/* PUBLIC NAVIGATION */}
         

            {/* SECURAL AUDIT GATEWAYS - ONLY IN SECURE SESSIONS */}
            {isAuthenticated && (
              <>
                <span className="h-5 w-[1px] bg-slate-200 dark:bg-slate-800 mr-2"></span>
                {role === "user" && (
  <>
    <NavLink to="/scan">Scan</NavLink>
    <NavLink to="/reports">Reports</NavLink>
  </>
)}

{role === "manufacturer" && (
  <>
    <NavLink to="/medicines"
    className={({ isActive }) =>
    `flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all ${
      isActive
        ? "bg-cyan-500/10 text-cyan-500 font-extrabold"
        : "text-slate-550 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
    }`
  }
    >Medicines</NavLink>
    <NavLink
  to="/qr"
  className={({ isActive }) =>
    `flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all ${
      isActive
        ? "bg-cyan-500/10 text-cyan-500 font-extrabold"
        : "text-slate-550 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
    }`
  }
>
  <QrCode className="w-4 h-4" />
  QR Codes
</NavLink>
  </>
)}

{role === "admin" && (
  <>
    <NavLink to="/">Dashboard</NavLink>
    <NavLink to="/manufacturers">Manufacturers</NavLink>
    
  </>
)}
              </>
            )}
          </nav>}

          {/* Setting utility bar controls */}
          <div className="flex items-center gap-2">
            {/* Mode Switcher */}
            <button
              onClick={toggleTheme}
              className="p-2 sm:p-2.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/50 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/50 cursor-pointer transition-all"
              title="Switch Themes"
              id="theme-toggler"
            >
              {theme === "dark" ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-indigo-500" />}
            </button>

            {/* Profile log details */}
            {isAuthenticated ? (
              <div className="hidden sm:flex items-center gap-2.5 bg-slate-500/5 p-1 px-3 rounded-full border border-slate-205/60 dark:border-slate-800">
                <div className="text-[10px] text-right font-sans">
                  <div className="font-bold text-slate-800 dark:text-white leading-none">{user?.name}</div>
                  <div className="text-slate-400 capitalize mt-0.5 font-mono tracking-tighter text-[8px]">[{user?.role}]</div>
                </div>
                <div className="p-1 px-2 rounded-full bg-cyan-505/10 text-cyan-500 border border-cyan-500/20 font-bold text-xs select-none">
                  {user?.name.substring(0, 2).toUpperCase()}
                </div>
                
                <button
                  onClick={handleLogout}
                  className="p-1.5 rounded-full text-slate-400 hover:text-rose-500 cursor-pointer transition-all"
                  title="Logout session"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => navigate("/login")}
                className="px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs font-bold text-white bg-gradient-to-r from-cyan-500 to-sky-500 rounded-lg shadow shadow-cyan-500/5 select-none hover:scale-101 active:scale-95 transition-all cursor-pointer"
              >
                Sign In
              </button>
            )}

            {/* Mobile burger button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer transition-all rounded"
              id="mobile-navigation-toggler"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <AlignJustify className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </header>

      {/* Mobile Menu Panel Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden glass border-b border-slate-204/60 dark:border-slate-800 relative z-30 p-4 space-y-2 animate-fade-in text-xs font-extrabold shadow-lg">
          {role === "user" && (
  <>
    <NavLink to="/scan">Scan</NavLink>
    <NavLink to="/reports">Reports</NavLink>
  </>
)}

          {isAuthenticated && (
            <>
              <div className="h-[1px] bg-slate-200 dark:bg-slate-800 my-2"></div>
              

             {role === "admin" && (
  <>
    <NavLink to="/">Dashboard</NavLink>
    <NavLink to="/manufacturers">Manufacturers</NavLink>
  </>
)}

              {role === "manufacturer" && (
  <>
    <NavLink 
    to="/medicines"
    className={({ isActive }) =>
    `flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all ${
      isActive
        ? "bg-cyan-500/10 text-cyan-500 font-extrabold"
        : "text-slate-550 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
    }`
  }
    >Medicines</NavLink>
    <NavLink
  to="/qr"
  className={({ isActive }) =>
    `flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all ${
      isActive
        ? "bg-cyan-500/10 text-cyan-500 font-extrabold"
        : "text-slate-550 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
    }`
  }
>
  <QrCode className="w-4 h-4" />
  QR Codes
</NavLink>
  </>
)}

              <div className="h-[1px] bg-slate-200 dark:bg-slate-800 my-2"></div>
              <div className="flex justify-between items-center p-2">
                <div>
                  <div className="text-[11px] font-bold text-slate-800 dark:text-white leading-none">{user?.name}</div>
                  <div className="text-[9px] text-slate-400 font-mono mt-1">Role: {user?.role}</div>
                </div>
                <button
                  onClick={() => {
                    handleLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="p-1 px-3 text-[10px] font-bold bg-rose-500/10 text-rose-500 rounded flex items-center gap-1 cursor-pointer transition-all"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Log Out
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Master Main view screen layout */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1">
  <Routes>

    <Route
      path="/login"
      element={<AuthView />}
    />

    <Route
      path="/"
      element={
        <ProtectedRoute allowedRoles={["admin"]}>
          <DashboardView />
        </ProtectedRoute>
      }
    />

    <Route
      path="/manufacturers"
      element={
        <ProtectedRoute allowedRoles={["admin"]}>
          <ManufacturersView />
        </ProtectedRoute>
      }
    />

    <Route
      path="/medicines"
      element={
        <ProtectedRoute allowedRoles={["manufacturer", "admin"]}>
          <MedicinesView />
        </ProtectedRoute>
      }
    />

    <Route
      path="/qr"
      element={
        <ProtectedRoute allowedRoles={["manufacturer", "admin"]}>
          <QRGeneratorView />
        </ProtectedRoute>
      }
    />

    <Route
      path="/scan"
      element={
        <ProtectedRoute allowedRoles={["user"]}>
          <VerificationScanningView />
        </ProtectedRoute>
      }
    />

    <Route
      path="/reports"
      element={
        <ProtectedRoute allowedRoles={["user"]}>
          <ReportingView />
        </ProtectedRoute>
      }
    />

   <Route
  path="*"
  element={
    !isAuthenticated ? (
      <Navigate to="/login" replace />
    ) : role === "admin" ? (
      <Navigate to="/" replace />
    ) : role === "manufacturer" ? (
      <Navigate to="/medicines" replace />
    ) : (
      <Navigate to="/scan" replace />
    )
  }
/>

  </Routes>
</main>

      {/* Minimalistic Craft Footer */}
      <footer className="py-6 text-center border-t border-slate-100 dark:border-slate-900/60 bg-white/20 dark:bg-slate-950/20 text-[10px] text-slate-400 relative z-10 select-none">
        <p className="font-bold flex items-center justify-center gap-1.5 tracking-wider uppercase">
          <ShieldCheck className="w-3.5 h-3.5 text-cyan-500" />
          PharmaShield Ledger Cryptosecurity Platform
        </p>
        <p className="opacity-60 font-mono mt-1 font-sans">
          Copyright © 2026 PharmaShield Inc. All WHO global certificates authenticated automatically.
        </p>
      </footer>

    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <MainLayout />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
