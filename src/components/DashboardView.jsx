import React from "react";
import { useQuery } from "@tanstack/react-query";
import { apiAdmin } from "../lib/api.js";
import { 
  ShieldCheck, 
  AlertOctagon, 
  Binary, 
  Building2, 
  Gauge, 
  Activity, 
  RefreshCw, 
  MapPin, 
  Smartphone 
} from "lucide-react";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Legend 
} from "recharts";

export default function DashboardView() {
  const { data: stats, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["adminStats"],
    queryFn: apiAdmin.getStats,
    refetchInterval: 15000 // refresh every 15s to keep scanner simulation logs dynamic
  });

  const COLORS = ["#06b6d4", "#0ea5e9", "#10b981", "#f59e0b", "#f43f5e"];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-20">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium opacity-70 animate-pulse">Loading real-time audit ledger...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Upper header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <Gauge className="w-6 h-6 text-cyan-500" />
            Supply Chain Audit Analytics
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time ledger overview, active pharmaceutical registrations, scan logs, and suspected counterfeit alerts.
          </p>
        </div>
        
        <button
          onClick={() => refetch()}
          className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white glass rounded-lg transition-all cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${isRefetching ? "animate-spin" : ""}`} />
          Refresh Registry
        </button>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Genuine Ratio Card */}
        <div className="glass-card p-5 rounded-2xl relative overflow-hidden" id="kpi-genuine-ratio">
          <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/10 rounded-full blur-2xl -mr-6 -mt-6"></div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">Genuine Integrity</p>
          <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-2">
            {stats?.genuineRatio}%
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Verified genuine product scans</p>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Secure Cryptographic Protection</span>
          </div>
        </div>

        {/* Total Scans Card */}
        <div className="glass-card p-5 rounded-2xl relative overflow-hidden" id="kpi-total-scans">
          <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/10 rounded-full blur-2xl -mr-6 -mt-6"></div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">System Scan Load</p>
          <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-2">
            {stats?.totalScans}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Global dynamic queries logged</p>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-cyan-600 dark:text-cyan-400">
            <Activity className="w-4 h-4" />
            <span>Real-time scanner triggers auto-updated</span>
          </div>
        </div>

        {/* Counterfeiting Reports Card */}
        <div className="glass-card p-5 rounded-2xl relative overflow-hidden" id="kpi-total-reports">
          <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/10 rounded-full blur-2xl -mr-6 -mt-6"></div>
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400 font-sans">Counterfeit Reports</p>
          <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-2">
            {stats?.totalReports}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Suspected fake products lodged</p>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
            <AlertOctagon className="w-4 h-4" />
            <span>Requires instant supply investigation</span>
          </div>
        </div>

        {/* Manufacturers count */}
        <div className="glass-card p-5 rounded-2xl relative overflow-hidden" id="kpi-registered-partners">
          <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/10 rounded-full blur-2xl -mr-6 -mt-6"></div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">Registered Licences</p>
          <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-2">
            {stats?.totalManufacturers}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Verified partner pharma centers</p>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-sky-600 dark:text-sky-400">
            <Building2 className="w-4 h-4" />
            <span>Valid WHO supply licenses</span>
          </div>
        </div>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Scans Traffic History */}
        <div className="glass-card p-5 rounded-2xl lg:col-span-2">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-md font-bold text-slate-800 dark:text-white">Validation Flow</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Timeline of genuine authentication vs fake discoveries</p>
            </div>
            <div className="flex gap-4 text-xs">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-cyan-500"></span> Genuine</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Fake / Threat</span>
            </div>
          </div>
          
          <div className="h-64 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.scansOverTime || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorGenuine" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorFake" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(156, 163, 175, 0.1)" />
                <XAxis dataKey="date" stroke="currentColor" className="text-xs opacity-50 font-sans" />
                <YAxis stroke="currentColor" className="text-xs opacity-50 font-sans" />
                <Tooltip 
                  contentStyle={{ 
                    background: "rgba(15, 23, 42, 0.95)", 
                    border: "1px solid rgba(255,255,255,0.1)", 
                    borderRadius: "12px",
                    color: "#fff"
                  }} 
                />
                <Area type="monotone" dataKey="genuine" stroke="#06b6d4" strokeWidth={2} fillOpacity={1} fill="url(#colorGenuine)" />
                <Area type="monotone" dataKey="fake" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#colorFake)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dosage Formulation Distribution */}
        <div className="glass-card p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <h3 className="text-md font-bold text-slate-800 dark:text-white">Active Product Types</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Distribution of registered dose formats list</p>
          </div>

          <div className="h-44 mt-3 flex justify-center items-center">
            {stats?.dosageFormDistribution && stats.dosageFormDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.dosageFormDistribution}
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {stats.dosageFormDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      background: "rgba(15, 23, 42, 0.95)", 
                      border: "1px solid rgba(255,255,255,0.1)", 
                      borderRadius: "12px",
                      color: "#fff"
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-slate-400">No drugs indexed</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4 text-[11px] font-sans">
            {stats?.dosageFormDistribution?.map((d,i) => (
              <div key={d.name} className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: COLORS[i % COLORS.length] }}></span>
                <span className="truncate opacity-80 text-slate-700 dark:text-slate-300">{d.name} ({d.value})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tables - Recent Activity Logs & Counterfeits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Scan History */}
        <div className="glass-card p-5 rounded-2xl overflow-hidden">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-md font-bold text-slate-800 dark:text-white">System Verification Log</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Activity monitor logging end-user smartphone scans</p>
            </div>
            <span className="text-[10px] px-2 py-0.5 font-mono font-medium rounded bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 uppercase tracking-widest animate-pulse">
              LIVE RECORD
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-150 dark:border-slate-800/60 pb-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="py-2.5 px-3">Product Name</th>
                  <th className="py-2.5 px-3">Batch & S/N</th>
                  <th className="py-2.5 px-3">Location & OS</th>
                  <th className="py-2.5 px-3 text-right">Integrity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 text-xs">
                {stats?.recentScans?.slice(0, 5).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-550/10 dark:hover:bg-slate-800/20 transition-all font-sans">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-800 dark:text-white">{log.medicineName}</div>
                      <div className="text-[10px] text-slate-400 font-mono tracking-tighter">{log.qrId}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div>{log.batchNumber}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{log.serialNumber}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[10px]">
                      <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300">
                        <MapPin className="w-3 h-3 text-cyan-500 shrink-0" />
                        <span className="truncate max-w-[120px]">{log.location}</span>
                      </div>
                      <div className="flex items-center gap-1 text-slate-400 mt-0.5">
                        <Smartphone className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[120px]">{log.device}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.scanStatus === 'genuine' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                        log.scanStatus === 'expired' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' :
                        'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      }`}>
                        {log.scanStatus.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Counterfeit Safety Alerts */}
        <div className="glass-card p-5 rounded-2xl overflow-hidden">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-md font-bold text-slate-800 dark:text-white">Active Counterfeit Alerts</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Formal patient reports requiring enforcement inspection</p>
            </div>
            <span className="bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] font-bold px-2.5 py-0.5 rounded-full animate-pulse-fast">
              CRITICAL
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-150 dark:border-slate-800/60 pb-2 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="py-2.5 px-3">Suspected Medicine</th>
                  <th className="py-2.5 px-3">Observation</th>
                  <th className="py-2.5 px-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 text-xs">
                {stats?.recentReports?.slice(0, 5).map((rep) => (
                  <tr key={rep.id} className="hover:bg-slate-50/10 dark:hover:bg-slate-800/20 transition-all">
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-800 dark:text-white">{rep.medicineName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">Lot: {rep.batchNumber} | Sec: {rep.serialNumber}</div>
                    </td>
                    <td className="py-3 px-3">
                      <p className="text-slate-600 dark:text-slate-350 line-clamp-2 max-w-[220px] text-[11px] leading-relaxed">
                        {rep.description}
                      </p>
                      <span className="text-[9px] text-slate-400 mt-1 block">By: {rep.reporterEmail}</span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[9px] font-extrabold tracking-wide ${
                        rep.status === 'resolved' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                        rep.status === 'reviewing' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' :
                        'bg-red-500/10 text-red-600 dark:text-red-400'
                      }`}>
                        {rep.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
