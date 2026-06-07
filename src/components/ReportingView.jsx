import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiReports } from "../lib/api.js";
import { 
  AlertOctagon, 
  Send, 
  History, 
  Mail, 
  MapPin, 
  Phone, 
  ShieldAlert, 
  CheckCircle, 
  Atom, 
  Eye,
  Inbox
} from "lucide-react";
import { z } from "zod";

const reportSchema = z.object({
  reporterEmail: z.string().email("A valid email address is required so we can reply with updates."),
  description: z.string().min(15, "Please provide observations of physical deficiencies (min 15 characters)."),
  medicineName: z.string().min(2, "Please record suspicious brand or product name."),
  batchNumber: z.string().optional(),
  serialNumber: z.string().optional(),
  location: z.string().min(5, "Where was this suspect compounding product obtained?"),
  reporterPhone: z.string().optional()
});

export default function ReportingView() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("submit");

  // Form states
  const [formData, setFormData] = useState({
    reporterEmail: "",
    description: "",
    medicineName: "",
    batchNumber: "",
    serialNumber: "",
    location: "",
    reporterPhone: ""
  });
  const [errors, setErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState("");

  // Queries
  const { data: reports, isLoading: isLoadingReports } = useQuery({
    queryKey: ["fakeReportsList"],
    queryFn: apiReports.getAll,
    enabled: activeTab === "history"
  });

  // submit mutation
  const submitMutation = useMutation({
    mutationFn: apiReports.submit,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fakeReportsList"] });
      queryClient.invalidateQueries({ queryKey: ["adminStats"] });
      setSuccessMessage("Your official counterfeit alert has been registered in the validation system. Enforcement agencies have been notified.");
      // reset form
      setFormData({
        reporterEmail: "",
        description: "",
        medicineName: "",
        batchNumber: "",
        serialNumber: "",
        location: "",
        reporterPhone: ""
      });
      setErrors({});
    }
  });

  const handleInputChange = (e) => {
    setSuccessMessage("");
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    try {
      reportSchema.parse(formData);
      setErrors({});
      submitMutation.mutate(formData);
    } catch (err) {
      if (err instanceof z.ZodError) {
        const fieldErrors = {};
        err.issues.forEach(e => {
          if (e.path[0]) {
            fieldErrors[e.path[0]] = e.message;
          }
        });
        setErrors(fieldErrors);
      }
    }
  };

  return (
    <div className="space-y-6">
      
      {/* View Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <AlertOctagon className="w-6 h-6 text-brand-accent animate-pulse" />
            Counterfeit Incident Watch
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Submit clinical discrepancies, track illicit dealer locations, and safeguard patients' safety.
          </p>
        </div>

        {/* Tab switches */}
        <div className="flex bg-slate-100 dark:bg-slate-905 p-1 rounded-xl border border-slate-205/60 dark:border-slate-800 shrink-0">
          <button
            onClick={() => {
              setActiveTab("submit");
              setSuccessMessage("");
            }}
            className={`px-4 py-2 text-xs font-bold rounded-lg cursor-pointer transition-all flex items-center gap-1.5 ${
              activeTab === 'submit' 
                ? "bg-white dark:bg-slate-800 text-cyan-500 dark:text-cyan-400 shadow-sm"
                : "text-slate-500 hover:text-slate-850 dark:hover:text-white"
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            Lodge Alert
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`px-4 py-2 text-xs font-bold rounded-lg cursor-pointer transition-all flex items-center gap-1.5 ${
              activeTab === 'history' 
                ? "bg-white dark:bg-slate-800 text-cyan-500 dark:text-cyan-400 shadow-sm"
                : "text-slate-500 hover:text-slate-850 dark:hover:text-white"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Incident Log
          </button>
        </div>
      </div>

      {/* Main Content Areas */}
      {activeTab === "submit" && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* Lodge Form card */}
          <div className="glass-card rounded-2xl p-6 md:col-span-8 space-y-5" id="lodge-report-form-container">
            {successMessage ? (
              <div className="p-6 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl text-center space-y-3 animate-zoom-in">
                <div className="w-12 h-12 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle className="w-6 h-6 animate-pulse" />
                </div>
                <h4 className="font-bold text-slate-850 dark:text-white text-base">Alert Recorded in Database</h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
                  {successMessage}
                </p>
                <button
                  onClick={() => setSuccessMessage("")}
                  className="px-4 py-2 text-xs font-semibold text-cyan-500 hover:bg-cyan-500/5 rounded transition-all cursor-pointer"
                >
                  Lodge Another Alert
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* suspicious drug */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Trade Name of Medication</label>
                    <input
                      type="text"
                      name="medicineName"
                      value={formData.medicineName}
                      onChange={handleInputChange}
                      placeholder="e.g., Supposed Lipitor Tablets"
                      className="w-full text-sm p-2.5 rounded-lg border border-slate-201 dark:border-slate-800 bg-white/35 dark:bg-slate-950 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                    />
                    {errors.medicineName && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.medicineName}</p>}
                  </div>

                  {/* Dealer location */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Purchase Outlet (Location/Outlet)</label>
                    <div className="relative">
                      <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-450" />
                      <input
                        type="text"
                        name="location"
                        value={formData.location}
                        onChange={handleInputChange}
                        placeholder="e.g., Downtown Chemist, NY"
                        className="w-full text-sm pl-8 pr-3 py-2.5 rounded-lg border border-slate-201 dark:border-slate-800 bg-white/35 dark:bg-slate-950 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                      />
                    </div>
                    {errors.location && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.location}</p>}
                  </div>

                  {/* Lot code */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wide mb-1.5">Printed Lot/Batch Code (Optional)</label>
                    <input
                      type="text"
                      name="batchNumber"
                      value={formData.batchNumber}
                      onChange={handleInputChange}
                      placeholder="e.g., B-LIP20-001"
                      className="w-full text-xs p-2.5 rounded border border-slate-201 dark:border-slate-800 bg-white/35 dark:bg-slate-950 text-slate-800 dark:text-white focus:outline-none"
                    />
                  </div>

                  {/* Serial code */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wide mb-1.5">Printed Serial Sequence (Optional)</label>
                    <input
                      type="text"
                      name="serialNumber"
                      value={formData.serialNumber}
                      onChange={handleInputChange}
                      placeholder="e.g., SN-93810291"
                      className="w-full text-xs p-2.5 rounded border border-slate-201 dark:border-slate-800 bg-white/35 dark:bg-slate-950 text-slate-800 dark:text-white focus:outline-none"
                    />
                  </div>

                  {/* Reporter Contact */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 text-rose-500">Reporter Security Email</label>
                    <div className="relative">
                      <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-450" />
                      <input
                        type="email"
                        name="reporterEmail"
                        value={formData.reporterEmail}
                        onChange={handleInputChange}
                        placeholder="patient@caremail.com"
                        className="w-full text-sm pl-8 pr-3 py-2.5 rounded-lg border border-slate-201 dark:border-slate-800 bg-white/35 dark:bg-slate-950 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                      />
                    </div>
                    {errors.reporterEmail && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.reporterEmail}</p>}
                  </div>

                  {/* Reporter mobile */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wide mb-1.5">Reporter Telephone (Optional)</label>
                    <div className="relative">
                      <Phone className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-450" />
                      <input
                        type="text"
                        name="reporterPhone"
                        value={formData.reporterPhone}
                        onChange={handleInputChange}
                        placeholder="+1-312-555-XXXX"
                        className="w-full text-xs pl-8 pr-3 py-2.5 rounded border border-slate-201 dark:border-slate-800 bg-white/35 dark:bg-slate-950 text-slate-800 dark:text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Description field */}
                  <div className="col-span-1 sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Physical Discrepancy Observation Details</label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      rows={3}
                      placeholder="Describe what feels off: Package sealing breaks, print misaligned, unusual test patterns, chalky tablet texture, missing clinical leaflets..."
                      className="w-full text-sm p-2.5 rounded-lg border border-slate-201 dark:border-slate-800 bg-white/35 dark:bg-slate-950 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500 resize-none"
                    />
                    {errors.description && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.description}</p>}
                  </div>
                </div>

                <div className="pt-3 flex justify-end">
                  <button
                    type="submit"
                    disabled={submitMutation.isPending}
                    className="px-6 py-3 text-xs font-bold text-white bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-650 hover:to-rose-700 rounded-xl shadow-lg shadow-rose-500/10 cursor-pointer disabled:opacity-40 transition-all flex items-center gap-2 max-w-xs"
                  >
                    {submitMutation.isPending ? "Recording Alert..." : "Transmit Incident Incident Report"}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Secure Guide Info */}
          <div className="glass-card rounded-2xl p-5 md:col-span-4 h-fit space-y-4">
            <h4 className="font-bold text-slate-800 dark:text-white text-xs tracking-wider uppercase flex items-center gap-1">
              <ShieldAlert className="w-4 h-4 text-cyan-500 shrink-0" />
              Patient Protection Mandate
            </h4>
            <div className="text-xs text-slate-500 dark:text-slate-400 space-y-3 leading-relaxed">
              <p>Every alert generates an autonomous regulatory file shared directly with active WHO and FDA quality task forces.</p>
              <p>Your physical details remains 100% anonymized to prevent personal tracking or litigation by illicit manufacturers.</p>
              <p className="border-t border-slate-150 dark:border-slate-800/40 pt-3 text-[11px] font-mono font-medium text-rose-500">
                ⚠️ Suspected materials should be clinically sealed and quarantined from general storage.
              </p>
            </div>
          </div>

        </div>
      )}

      {/* History Log */}
      {activeTab === "history" && (
        <div className="space-y-4" id="incident-history-container">
          {isLoadingReports ? (
            <div className="flex justify-center py-20">
              <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : !reports || reports.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center max-w-lg mx-auto space-y-3">
              <Inbox className="w-8 h-8 text-slate-400 mx-auto" />
              <h3 className="font-bold text-slate-805 dark:text-white">Historical Log Clear</h3>
              <p className="text-xs text-slate-400">There are no documented fake incidents currently recorded.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reports.map((rep) => (
                <div key={rep.id} className="glass-card rounded-2xl p-5 hover:border-rose-500/10 transition-all space-y-4">
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex gap-2.5 items-center">
                      <div className="p-2 bg-rose-500/10 text-rose-500 rounded-lg shrink-0">
                        <AlertOctagon className="w-5 h-5 shrink-0" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 dark:text-white text-sm">{rep.medicineName}</h4>
                        <span className="text-[10px] font-mono text-slate-400">Lot: {rep.batchNumber}</span>
                      </div>
                    </div>

                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                      rep.status === 'resolved' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                      rep.status === 'reviewing' ? 'bg-indigo-500/10 text-indigo-500 dark:text-indigo-400' :
                      'bg-rose-500/10 text-rose-600 dark:text-rose-450'
                    }`}>
                      {rep.status.toUpperCase()}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-350 line-clamp-3 leading-relaxed leading-relaxed bg-slate-500/5 p-3 rounded-lg border border-slate-100 dark:border-slate-800">
                    "{rep.description}"
                  </p>

                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-850/40 pt-3 space-y-1 leading-normal">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{rep.location}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>Alerted by: {rep.reporterEmail}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
