import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiMedicines, apiManufacturers } from "../lib/api.js";
import { 
  Pill, 
  Trash2, 
  Edit3, 
  Plus, 
  X, 
  Search, 
  Layers, 
  Calendar, 
  Archive, 
  ShieldAlert, 
  ChevronDown, 
  Boxes 
} from "lucide-react";
import { z } from "zod";

const medicineSchema = z.object({
  name: z.string().min(2, "Product name is required"),
  genericName: z.string().min(2, "Generic generic/chemical name is required"),
  manufacturerId: z.string().min(1, "Please select an authorized manufacturer"),
  dosageForm: z.string().min(1, "Please define formulation type"),
  strength: z.string().min(1, "Dosage strength descriptor is required"),
  description: z.string().min(10, "A clear product description is required (min 10 chars)")
});

export default function MedicinesView() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState(null);
  
  // Batches state for the active form
  const [batchesList, setBatchesList] = useState([]);
  const [newBatchNo, setNewBatchNo] = useState("");
  const [newBatchMfg, setNewBatchMfg] = useState("");
  const [newBatchExp, setNewBatchExp] = useState("");
  const [newBatchQty, setNewBatchQty] = useState(1);
  const [batchError, setBatchError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    genericName: "",
    manufacturerId: "",
    dosageForm: "Tablet",
    strength: "",
    description: ""
  });
  const [errors, setErrors] = useState({});

  // Active Medicines list
  const { data: meds, isLoading: isLoadingMeds } = useQuery({
    queryKey: ["medicines", search],
    queryFn: () => apiMedicines.getAll({ search })
  });

  // Manufacturers query (for the selection dropdown)
  const { data: mfgs } = useQuery({
    queryKey: ["manufacturersListSelect"],
    queryFn: () => apiManufacturers.getAll({ limit: 100 })
  });

  // mutations
  const createMutation = useMutation({
    mutationFn: apiMedicines.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["medicines"] });
      queryClient.invalidateQueries({ queryKey: ["adminStats"] });
      closeModal();
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => apiMedicines.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["medicines"] });
      closeModal();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: apiMedicines.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["medicines"] });
      queryClient.invalidateQueries({ queryKey: ["adminStats"] });
    }
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const openAddModal = () => {
    setEditingMed(null);
    setFormData({
      name: "",
      genericName: "",
      manufacturerId: mfgs?.data?.[0]?.id || "",
      dosageForm: "Tablet",
      strength: "",
      description: ""
    });
    setBatchesList([]);
    setErrors({});
    setIsModalOpen(true);
  };

  const openEditModal = (med) => {
    setEditingMed(med);
    setFormData({
      name: med.name,
      genericName: med.genericName,
      manufacturerId: med.manufacturerId,
      dosageForm: med.dosageForm,
      strength: med.strength,
      description: med.description
    });
    setBatchesList(med.batches || []);
    setErrors({});
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingMed(null);
    setBatchesList([]);
    setNewBatchNo("");
    setNewBatchMfg("");
    setNewBatchExp("");
    setNewBatchQty(1);
    setBatchError("");
    setErrors({});
  };

  const handleAddBatch = () => {
    setBatchError("");
    if (!newBatchNo || !newBatchMfg || !newBatchExp || newBatchQty <= 0) {
      setBatchError("Fill in all active batch parameters carefully.");
      return;
    }
    if (batchesList.some(b => b.batchNumber.toLowerCase() === newBatchNo.trim().toLowerCase())) {
      setBatchError("A batch with this specific lot identifier already exists in list.");
      return;
    }

    const mfgDate = new Date(newBatchMfg);
    const expDate = new Date(newBatchExp);
    if (expDate <= mfgDate) {
      setBatchError("Expiry date must occur after the chemical compounding date.");
      return;
    }

    const added = {
  batchNumber: newBatchNo.trim().toUpperCase(),
  manufacturingDate: newBatchMfg,
  expiryDate: newBatchExp,
  quantity: Number(newBatchQty)
};

    setBatchesList(prev => [...prev, added]);
    // clear input fields
    setNewBatchNo("");
    setNewBatchQty(1);
    setNewBatchMfg(""); 
  setNewBatchExp(""); 
  };

  const handleRemoveBatch = (index) => {
    setBatchesList(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    try {
      medicineSchema.parse(formData);
      setErrors({});

      const requestPayload = {
        ...formData,
        batches: batchesList
      };

      if (editingMed) {
        updateMutation.mutate({ id: editingMed.id, data: requestPayload });
      } else {
        console.log(requestPayload);
        createMutation.mutate(requestPayload);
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
      }
    }
  };

  const handleDelete = (id) => {
    if (confirm("De-registering this drug releases it from the secure list and invalidates its active batch scan profiles. Proceed?")) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <Pill className="w-6 h-6 text-cyan-500" />
            Vetted Medicines Register
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Audit secure pharmaceutical assets, generic formulations, strength profiles, and chemical lot/batch codes.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-600 hover:to-sky-600 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-lg cursor-pointer transition-all active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Add Medication
        </button>
      </div>

      {/* Filters and search bar */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
        <input
          type="text"
          placeholder="Lookup drugs by name, generic classification, active components, or partner manufacturer..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-205 dark:border-slate-800 bg-white/50 dark:bg-slate-900/40 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all text-slate-850 dark:text-white"
        />
      </div>

      {isLoadingMeds ? (
        <div className="flex justify-center p-20">
          <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : meds?.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center max-w-xl mx-auto space-y-4">
          <div className="p-4 bg-slate-150 dark:bg-slate-800/60 rounded-full w-14 h-14 flex items-center justify-center mx-auto text-slate-400">
            <Pill className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-slate-800 dark:text-white">No Medicines Registered Yet</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Choose "Add Medication" above to index new formulations into the PharmaShield verification log.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {meds?.map((med) => (
            <div 
              key={med.id} 
              className="glass-card rounded-2xl p-5 hover:border-cyan-500/30 transition-all relative group flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start gap-3">
                  <div className="flex gap-3">
                    <div className="p-3 bg-gradient-to-tr from-cyan-500/15 to-sky-500/10 text-cyan-600 dark:text-cyan-400 rounded-xl h-fit shrink-0">
                      <Pill className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="font-bold text-slate-800 dark:text-white text-base leading-snug">
                          {med.name}
                        </h3>
                        <span className="text-[10px] font-mono bg-cyan-100 dark:bg-slate-850 text-cyan-700 dark:text-cyan-400 px-1.5 py-0.5 rounded">
                          {med.strength}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                          {med.dosageForm}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium font-mono mt-0.5">
                        {med.genericName}
                      </p>
                    </div>
                  </div>

                  <span className="text-[10px] font-semibold text-slate-400 shrink-0 font-mono">
                    ID: {med.id}
                  </span>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="text-xs text-slate-600 dark:text-slate-350 bg-slate-50/50 dark:bg-slate-900/20 p-2.5 rounded-lg border border-slate-100/50 dark:border-slate-850/20">
                    <span className="font-bold text-slate-700 dark:text-slate-400">Manufacturer Location: </span>
                    {med.manufacturerName}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {med.description}
                  </p>
                </div>

                {/* Batch list logs */}
                <div className="mt-5 border-t border-slate-100 dark:border-slate-850/40 pt-4" id={`med-batches-${med.id}`}>
                  <div className="flex items-center gap-1.5 mb-2.5 text-xs font-bold text-slate-700 dark:text-slate-350">
                    <Boxes className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                    Active Pharmaceutical Lots ({med.batches?.length || 0})
                  </div>

                  {(!med.batches || med.batches.length === 0) ? (
                    <div className="flex items-center gap-1.5 p-2 bg-amber-500/5 text-amber-600 dark:text-amber-400 text-[11px] rounded border border-amber-500/10">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>This medicine has no authenticated chemical compounding batches ledger.</span>
                    </div>
                  ) : (
                    <div className="max-h-36 overflow-y-auto space-y-1.5 pr-2.5 font-mono text-[10px]">
                      {med.batches.map((b) => {
                        const isExpired = new Date(b.expiryDate) < new Date();
                        return (
                          <div 
                            key={b.batchNumber} 
                            className={`flex justify-between items-center p-2 rounded border transition-all ${
                              isExpired 
                                ? "bg-rose-500/5 border-rose-500/15 text-rose-600 dark:text-rose-450" 
                                : "bg-white/30 dark:bg-slate-900/30 border-slate-100 dark:border-slate-850 text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            <div>
                              <div className="font-bold flex items-center gap-1">
                                <span>Batch: {b.batchNumber}</span>
                                {isExpired && <span className="bg-rose-500/10 px-1 py-0.2 rounded text-[8px] animate-pulse">EXPIRED</span>}
                              </div>
                              <div className="text-[9px] text-slate-400 mt-0.5 flex gap-3">
                                <span className="flex items-center gap-0.5"><Calendar className="w-3 h-3 text-slate-400 shrink-0" /> Mfg: {b.manufacturingDate}</span>
                                <span className="flex items-center gap-0.5"><HistoryText className="w-3 h-3 text-slate-400 shrink-0" /> Exp: {b.expiryDate}</span>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="font-bold opacity-80">{b.quantity.toLocaleString()} units</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-50 dark:border-slate-850/20 flex justify-end gap-2 shrink-0">
                <button
                  onClick={() => openEditModal(med)}
                  className="p-1 px-3 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/5 rounded transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Modify Drug
                </button>
                <button
                  onClick={() => handleDelete(med.id)}
                  className="p-1 px-3 text-xs font-semibold text-rose-600 hover:bg-rose-500/5 rounded transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  De-Authorize
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Overlay Dialog Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-md animate-fade-in">
          <div className="glass-card rounded-2xl w-full max-w-2xl overflow-hidden animate-zoom-in shadow-2xl relative">
            <div className="flex justify-between items-center p-5 border-b border-slate-100 dark:border-slate-850/60">
              <h3 className="font-bold text-slate-800 dark:text-white text-lg flex items-center gap-2">
                <Layers className="w-5 h-5 text-cyan-500" />
                {editingMed ? "Update Formulation Details" : "Index New Medicine Asset"}
              </h3>
              <button 
                onClick={closeModal} 
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[85vh] overflow-y-auto" id="medicine-form">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Trade Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="e.g., Lipitor, Ventolin"
                    className="w-full text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/35 dark:bg-slate-905 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                  {errors.name && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.name}</p>}
                </div>

                {/* Generic component */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Active Chemical Compound (Generic)</label>
                  <input
                    type="text"
                    name="genericName"
                    value={formData.genericName}
                    onChange={handleInputChange}
                    placeholder="e.g., Atorvastatin, Amoxicillin"
                    className="w-full text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/35 dark:bg-slate-905 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                  {errors.genericName && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.genericName}</p>}
                </div>

                {/* Strength */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Active Dosage Strength</label>
                  <input
                    type="text"
                    name="strength"
                    value={formData.strength}
                    onChange={handleInputChange}
                    placeholder="e.g., 500mg, 100mcg"
                    className="w-full text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/35 dark:bg-slate-905 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                  {errors.strength && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.strength}</p>}
                </div>

                {/* Dosage formulation type */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Dosage Form</label>
                  <select
                    name="dosageForm"
                    value={formData.dosageForm}
                    onChange={handleInputChange}
                    className="w-full text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/35 dark:bg-slate-905 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500 bg-slate-50 dark:bg-slate-950"
                  >
                    <option value="Tablet">Tablet / Pill</option>
                    <option value="Capsule">Hard/Soft Capsule</option>
                    <option value="Syrup">Oral Suspension (Syrup)</option>
                    <option value="Injection">Liquid Ampoule / Injection</option>
                    <option value="Ointment">Cream / Topical Ointment</option>
                  </select>
                </div>

                {/* Manufacturer selection dropdown (loads registered active manufacturers list) */}
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Authorized Licencing Plant Link</label>
                  <select
                    name="manufacturerId"
                    value={formData.manufacturerId}
                    onChange={handleInputChange}
                    className="w-full text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/35 dark:bg-slate-905 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500 bg-slate-50 dark:bg-slate-950"
                  >
                    {(!mfgs?.data || mfgs.data.length === 0) ? (
                      <option value="">No Active Manufacturer Plants Authorized</option>
                    ) : (
                      mfgs?.data?.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} - Licensed in {m.country} ({m.licenseNumber})
                        </option>
                      ))
                    )}
                  </select>
                  {errors.manufacturerId && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.manufacturerId}</p>}
                </div>

                {/* Description */}
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Clinical Descriptions & Indications</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={2}
                    placeholder="Indications, contraindications, packaging markers, active compounds details..."
                    className="w-full text-sm p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/35 dark:bg-slate-905 text-slate-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-cyan-500 resize-none"
                  />
                  {errors.description && <p className="text-[11px] text-rose-500 font-medium mt-1">{errors.description}</p>}
                </div>
              </div>

              {/* Batch Management inside forms */}
              <div className="border-t border-slate-100 dark:border-slate-850/60 pt-4" id="form-batch-manager">
                <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-1.5 mb-2">
                  <Archive className="w-4 h-4 text-cyan-500" />
                  Compounded Chemical Lots Management (Batches)
                </h4>

                {/* Dynamic Lot inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 bg-slate-500/5 dark:bg-slate-900/30 p-4 rounded-xl border border-slate-100 dark:border-slate-850/50">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Lot Number</label>
                    <input
                      type="text"
                      placeholder="e.g., LOT-LIP-X99"
                      value={newBatchNo}
                      onChange={(e) => setNewBatchNo(e.target.value)}
                      className="w-full text-xs p-2 rounded border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-950 text-slate-850 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Mfg Date</label>
                    <input
                      type="date"
                      value={newBatchMfg}
                      onChange={(e) => setNewBatchMfg(e.target.value)}
                      className="w-full text-xs p-2 rounded border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-950 text-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Expiry Date</label>
                    <input
                      type="date"
                      value={newBatchExp}
                      onChange={(e) => setNewBatchExp(e.target.value)}
                      className="w-full text-xs p-2 rounded border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-950 text-slate-850 dark:text-white"
                    />
                  </div>
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Quantity</label>
                      <input
                        type="number"
                        min={1}
                        placeholder="Qty units"
                        value={newBatchQty}
                        onChange={(e) => setNewBatchQty(Number(e.target.value))}
                        className="w-full text-xs p-2 rounded border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-950 text-slate-850 dark:text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddBatch}
                      className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold p-2.5 rounded transition-all cursor-pointer inline-flex items-center justify-center shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {batchError && <p className="text-[11px] text-rose-500 font-medium mt-1">{batchError}</p>}

                {/* Show batches list already added */}
                <div className="mt-3 space-y-1.5 font-mono text-[11px]">
                  {batchesList.length === 0 ? (
                    <p className="text-slate-400 text-xs text-center py-2 italic">No lots compiled. Registered drugs without lots will need lots formulated before generating QR codes.</p>
                  ) : (
                    <div className="max-h-36 overflow-y-auto space-y-1">
                      {batchesList.map((batch, index) => (
                        <div key={index} className="flex justify-between items-center p-2 rounded bg-white/30 dark:bg-slate-900/30 border border-slate-100 dark:border-slate-850/40 text-slate-700 dark:text-slate-350">
                          <div>
                            <span className="font-bold text-slate-900 dark:text-white">Lot: {batch.batchNumber}</span>
                            <span className="text-[10px] text-slate-400 ml-3">
                              Compounded: {batch.manufacturingDate} | Expires: {batch.expiryDate}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-semibold">{batch.quantity.toLocaleString()} items</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveBatch(index)}
                              className="text-rose-500 hover:text-rose-600 p-1 rounded hover:bg-rose-500/5 transition-all cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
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
                  Index Drug Code
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Inline component for the clock/calendar helper
function HistoryText({ className }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="10"></circle>
      <polyline points="12 6 12 12 16 14"></polyline>
    </svg>
  );
}
