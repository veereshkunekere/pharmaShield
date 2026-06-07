import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiManufacturers } from "../lib/api.js";
import { 
  Building2, 
  Search, 
  Plus, 
  Trash2, 
  Edit3, 
  X, 
  Building, 
  MapPin, 
  Mail, 
  Phone, 
  ChevronLeft, 
  ChevronRight,
  Sparkles
} from "lucide-react";
import { z } from "zod";

const manufacturerSchema = z.object({
  name: z.string().min(2, "Enterprise name is required (min 2 chars)"),
  licenseNumber: z.string().min(4, "Government FDA License is required"),
  country: z.string().min(2, "Operation country is required"),
  email: z.string().email("Please provide a valid corporate email"),
  phone: z.string().min(5, "Contact phone is required"),
  address: z.string().min(10, "A complete warehouse physical address is required"),
  status: z.enum(["active", "inactive"])
});

export default function ManufacturersView() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMfg, setEditingMfg] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    licenseNumber: "",
    country: "",
    email: "",
    phone: "",
    address: "",
    status: "active" 
  });
  const [errors, setErrors] = useState({});

  // Query Manufacturers list
  const { data, isLoading } = useQuery({
    queryKey: ["manufacturers", search, page],
    queryFn: () => apiManufacturers.getAll({ search, page, limit: 5 }),
    placeholderData: (previousData) => previousData
  });

  // Create/Update mutations
  const createMutation = useMutation({
    mutationFn: apiManufacturers.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["manufacturers"] });
      queryClient.invalidateQueries({ queryKey: ["adminStats"] });
      closeModal();
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => apiManufacturers.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["manufacturers"] });
      queryClient.invalidateQueries({ queryKey: ["adminStats"] });
      closeModal();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: apiManufacturers.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["manufacturers"] });
      queryClient.invalidateQueries({ queryKey: ["adminStats"] });
    }
  });

  const openAddModal = () => {
    setEditingMfg(null);
    setFormData({
      name: "",
      licenseNumber: "",
      country: "",
      email: "",
      phone: "",
      address: "",
      status: "active"
    });
    setErrors({});
    setIsModalOpen(true);
  };

  const openEditModal = (mfg) => {
    setEditingMfg(mfg);
    setFormData({
      name: mfg.name,
      licenseNumber: mfg.licenseNumber,
      country: mfg.country,
      email: mfg.email,
      phone: mfg.phone,
      address: mfg.address,
      status: mfg.status
    });
    setErrors({});
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingMfg(null);
    setErrors({});
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    try {
      // Validate via Zod
      manufacturerSchema.parse(formData);
      setErrors({});

      if (editingMfg) {
        updateMutation.mutate({ id: editingMfg.id, data: formData });
      } else {
        createMutation.mutate(formData);
      }
    } catch (err) {
      if (err instanceof z.ZodError) {
  const fieldErrors = {};

  err.issues.forEach((e) => {
    if (e.path[0]) {
      fieldErrors[e.path[0]] = e.message;
    }
  });

  setErrors(fieldErrors);
}
    }
  };

  const handleDelete = (id) => {
    if (confirm("Are you sure you want to revoke this pharmaceutical manufacturer license? This action deletes their verification profiles.")) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <Building2 className="w-6 h-6 text-cyan-500" />
            Pharma Manufacturer Ledger
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Regulate FDA and WHO pharmaceutical manufacturing licensees, validation keys, and plant locations.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-600 hover:to-sky-600 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-lg shadow-cyan-500/10 hover:shadow-cyan-500/20 active:scale-95 cursor-pointer transition-all"
        >
          <Plus className="w-4 h-4" />
          Authorize Plant
        </button>
      </div>

      {/* Filter and search bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Filter partners by name, ISO country code, or license token..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1); // Reset page on filter
            }}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-205 dark:border-slate-800 bg-white/50 dark:bg-slate-900/40 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all text-slate-800 dark:text-white"
          />
        </div>
      </div>

      {/* Manufacturer Cards Grid */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-20">
          <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : data?.data?.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center max-w-xl mx-auto space-y-4">
          <div className="p-4 bg-slate-100 dark:bg-slate-800/60 rounded-full w-14 h-14 flex items-center justify-center mx-auto text-slate-400">
            <Building className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-slate-800 dark:text-white">No Manufacturer Registrations Found</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              We couldn't locate any matching registered facilities in the secure blockchain ledger.
            </p>
          </div>
          <button
            onClick={openAddModal}
            className="px-4 py-2 text-xs font-semibold text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/15 rounded-lg transition-all cursor-pointer"
          >
            Authorize First Partner
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data?.data?.map((mfg) => (
              <div 
                key={mfg.id} 
                className="glass-card rounded-2xl p-5 hover:scale-[1.01] transition-all relative group flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 rounded-xl">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 dark:text-white text-base leading-tight">
                          {mfg.name}
                        </h3>
                        <span className="text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded mr-2">
                          ID: {mfg.id}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400">
                          {mfg.licenseNumber}
                        </span>
                      </div>
                    </div>

                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      mfg.status === 'active' 
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' 
                        : 'bg-slate-500/20 text-slate-500 dark:text-slate-400'
                    }`}>
                      {mfg.status.toUpperCase()}
                    </span>
                  </div>

                  <div className="mt-5 space-y-2 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800/40 pt-4">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{mfg.address}, {mfg.country}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{mfg.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{mfg.phone}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-50 dark:border-slate-800/30 flex justify-end gap-2 shrink-0">
                  <button
                    onClick={() => openEditModal(mfg)}
                    className="p-1 px-3 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/5 rounded transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Modify
                  </button>
                  <button
                    onClick={() => handleDelete(mfg.id)}
                    className="p-1 px-3 text-xs font-semibold text-rose-600 hover:bg-rose-500/5 rounded transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Revoke
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination controls */}
          {data?.pagination && data.pagination.pages > 1 && (
            <div className="flex justify-between items-center bg-white/30 dark:bg-slate-900/20 px-4 py-3 rounded-xl border border-slate-100 dark:border-slate-800/40 text-xs text-slate-500 max-w-sm mx-auto">
              <button
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 rounded disabled:opacity-30 cursor-pointer transition-all flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
              <span className="font-medium text-slate-700 dark:text-slate-350">
                Page {data.pagination.page} of {data.pagination.pages} ({data.pagination.total} facilities)
              </span>
              <button
                disabled={page >= data.pagination.pages}
                onClick={() => setPage(p => p + 1)}
                className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 rounded disabled:opacity-30 cursor-pointer transition-all flex items-center gap-1"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Edit Overlay Dialog Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-md animate-fade-in">
          <div className="glass-card rounded-2xl w-full max-w-lg overflow-hidden animate-zoom-in shadow-2xl relative">
            <div className="flex justify-between items-center p-5 border-b border-slate-100 dark:border-slate-850/60">
              <h3 className="font-bold text-slate-800 dark:text-white text-lg flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-cyan-500" />
                {editingMfg ? "Modify Manufacturer Details" : "Register Partner Manufacturer"}
              </h3>
              <button 
                onClick={closeModal} 
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Manufacturer Enterprise Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="e.g., Pfizer Inc."
                    className="w-full text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/35 dark:bg-slate-905 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                  {errors.name && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">FDA License Token</label>
                  <input
                    type="text"
                    name="licenseNumber"
                    value={formData.licenseNumber}
                    onChange={handleInputChange}
                    placeholder="e.g., LIC-US-991209"
                    className="w-full text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/35 dark:bg-slate-905 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                  {errors.licenseNumber && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.licenseNumber}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Facility Country</label>
                  <input
                    type="text"
                    name="country"
                    value={formData.country}
                    onChange={handleInputChange}
                    placeholder="e.g., Switzerland, USA"
                    className="w-full text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/35 dark:bg-slate-905 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                  {errors.country && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.country}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Corporate Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="sc@company.com"
                    className="w-full text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/35 dark:bg-slate-905 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                  {errors.email && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Emergency Contact Line</label>
                  <input
                    type="text"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="+1 800-XXX-XXXX"
                    className="w-full text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/35 dark:bg-slate-905 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                  {errors.phone && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.phone}</p>}
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Facility Warehouse Address</label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    rows={2}
                    placeholder="Provide full details of shipping docks/plants..."
                    className="w-full text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/35 dark:bg-slate-905 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500 resize-none"
                  />
                  {errors.address && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.address}</p>}
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Regulatory License Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className="w-full text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/35 dark:bg-slate-905 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500 bg-slate-50 dark:bg-slate-950"
                  >
                    <option value="active" className="text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-950">Active License verified</option>
                    <option value="inactive" className="text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-950">License temporarily suspended</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-5 border-t border-slate-100 dark:border-slate-850/60">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-600 hover:to-sky-600 rounded-xl shadow-md cursor-pointer disabled:opacity-50 transition-all flex items-center gap-1.5"
                >
                  {(createMutation.isPending || updateMutation.isPending) ? (
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  ) : null}
                  Authorize
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
