import React, { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiMedicines, apiQR } from "../lib/api.js";
import { 
  QrCode, 
  Download, 
  Layers, 
  Hash, 
  Search, 
  Sliders, 
  CheckCircle, 
  HelpCircle, 
  Sparkles,
  Inbox,
  Workflow,
  AlertTriangle
} from "lucide-react";
import QRCode from "qrcode";

export default function QRGeneratorView() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("single");
  const [search, setSearch] = useState("");
  const [selectedMedId, setSelectedMedId] = useState("");
  const [selectedBatchNo, setSelectedBatchNo] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [isGenuine, setIsGenuine] = useState(true);

  // Bulk parameters
  const [bulkCount, setBulkCount] = useState(10);
  const [bulkStartSerial, setBulkStartSerial] = useState("");

  const canvasRef = useRef(null);

  // Queries
  const { data: medicines } = useQuery({
    queryKey: ["medicinesListQR"],
    queryFn: () => apiMedicines.getAll()
  });

  const { data: qrList, isLoading: isLoadingQR } = useQuery({
    queryKey: ["qrCodesList"],
    queryFn: apiQR.getList,
    refetchInterval: 15000 // refresh regularly
  });

  // Calculate chosen medicine & update batch options
  const chosenMedicine = medicines?.find((m) => m.id === selectedMedId);

  useEffect(() => {
    if (medicines && medicines.length > 0 && !selectedMedId) {
      setSelectedMedId(medicines[0].id);
    }
  }, [medicines]);

  useEffect(() => {
    if (chosenMedicine) {
      if (chosenMedicine.batches && chosenMedicine.batches.length > 0) {
        setSelectedBatchNo(chosenMedicine.batches[0].batchNumber);
      } else {
        setSelectedBatchNo("");
      }
    }
  }, [chosenMedicine]);

  // Autofill random serials as helpers
  useEffect(() => {
    if (selectedMedId) {
      const rand = Math.floor(100000 + Math.random() * 899999);
      setSerialNumber(`SN-M${selectedMedId.replace("med-", "")}-${rand}`);
      setBulkStartSerial(`SN-M${selectedMedId.replace("med-", "")}-BLK`);
    }
  }, [selectedMedId, activeTab]);

  // mutations
  const generateSingleMutation = useMutation({
    mutationFn: apiQR.generate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["qrCodesList"] });
      queryClient.invalidateQueries({ queryKey: ["adminStats"] });
      
      alert("Cryptographic verification token registered in PharmaShield ledger.");
    },
    onError: (err) => {
      alert(err.response?.data?.error || "Failed to generate serialization.");
    }
  });

  const generateBulkMutation = useMutation({
    mutationFn: apiQR.generateBulk,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["qrCodesList"] });
      queryClient.invalidateQueries({ queryKey: ["adminStats"] });
      alert(res.message || "Bulk serialization lot compiled successfully.");
    },
    onError: (err) => {
      alert(err.response?.data?.error || "Failed to generate bulk lot.");
    }
  });

  const handleSingleSubmit = (e) => {
    e.preventDefault();
    if (!selectedMedId || !selectedBatchNo || !serialNumber) {
      alert("Please provide medication, lot, and serial tracking ID.");
      return;
    }
    generateSingleMutation.mutate({
      medicineId: selectedMedId,
      batchNumber: selectedBatchNo,
      serialNumber: serialNumber.trim().toUpperCase(),
      isGenuine
    });
  };

  const handleBulkSubmit = (e) => {
    e.preventDefault();
    if (!selectedMedId || !selectedBatchNo || bulkCount <= 0) {
      alert("Required parameters must be validated before generating lot.");
      return;
    }
    generateBulkMutation.mutate({
      medicineId: selectedMedId,
      batchNumber: selectedBatchNo,
      count: bulkCount,
      startSerialNumber: bulkStartSerial.trim().toUpperCase() || undefined,
      isGenuine
    });
  };

  // Canvas-based Dynamic Label Drawing Sticker Downloader

const downloadQRLabel = async (qr) => {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 460;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Background
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 400, 460);

  // Border
  ctx.strokeStyle = "#0891b2";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 386, 446);

  // Banner
  ctx.fillStyle = "#0891b2";
  ctx.fillRect(14, 14, 372, 50);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 18px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("PHARMASHIELD VERIFIED", 38, 46);

  // --- Generate real QR code into an offscreen canvas ---
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, qr.id, {
    width: 220,
    margin: 1,
    color: { dark: qr.isGenuine ? "#0f172a" : "#991b1b", light: "#ffffff" },
  });
  ctx.drawImage(qrCanvas, 90, 75, 220, 220); // center it

  // Text below QR
  ctx.fillStyle = "#1e293b";
  ctx.font = "bold 12px monospace";
  ctx.fillText(`TOKEN ID : ${qr.id}`, 30, 320);
  ctx.font = "600 11px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(`PRODUCT  : ${qr.medicineName}`, 30, 340);
  ctx.fillText(`LOT CODE : ${qr.batchNumber}`, 30, 358);
  ctx.font = "500 10px monospace";
  ctx.fillText(`SERIAL   : ${qr.serialNumber}`, 30, 376);

  ctx.fillStyle = qr.isGenuine ? "#059669" : "#dc2626";
  ctx.font = "bold 10px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(qr.isGenuine ? "SECURE CRYPTO TAG" : "TEST COUNTERFEIT", 260, 320);

  // Download
  const url = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.download = `PharmaShield-Label-${qr.id}.png`;
  link.href = url;
  link.click();
};

  // Filter listings
  const filteredQRs = qrList?.filter((q) => 
    q.id.toLowerCase().includes(search.toLowerCase()) ||
    q.medicineName.toLowerCase().includes(search.toLowerCase()) ||
    q.batchNumber.toLowerCase().includes(search.toLowerCase()) ||
    q.serialNumber.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white flex items-center gap-2">
            <QrCode className="w-6 h-6 text-cyan-500" />
            QR Cryptographic Coding Engine
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Provision unique QR tokens, configure dynamic secure parameters, and track serialized unit levels list.
          </p>
        </div>
      </div>

      {/* Main double column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Generator Panel */}
        <div className="glass-card rounded-2xl p-5 lg:col-span-5 h-fit" id="qr-generator-panel">
          <div className="flex bg-slate-100 dark:bg-slate-900/50 p-1 rounded-xl mb-5 border border-slate-200/50 dark:border-slate-800/40">
            <button
              onClick={() => setActiveTab("single")}
              className={`flex-1 text-center py-2 text-xs font-bold rounded-lg cursor-pointer transition-all ${
                activeTab === 'single' 
                  ? "bg-white dark:bg-slate-800 text-cyan-500 dark:text-cyan-400 font-extrabold shadow-sm" 
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
              }`}
            >
              Single Serial
            </button>
            <button
              onClick={() => setActiveTab("bulk")}
              className={`flex-1 text-center py-2 text-xs font-bold rounded-lg cursor-pointer transition-all ${
                activeTab === 'bulk' 
                  ? "bg-white dark:bg-slate-800 text-cyan-500 dark:text-cyan-400 font-extrabold shadow-sm" 
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
              }`}
            >
              Bulk Lot Serialization
            </button>
          </div>

          {!medicines || medicines.length === 0 ? (
            <div className="text-center p-8 text-slate-400 space-y-2">
              <Inbox className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-xs font-medium">No prescription medicines indexed yet.</p>
              <p className="text-[10px]">Add structured medicines before programming dynamic QRs logs.</p>
            </div>
          ) : (
            <div className="space-y-4">
              
              {/* Common select dropdowns */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Target Medication</label>
                  <select
                    value={selectedMedId}
                    onChange={(e) => setSelectedMedId(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-950 text-slate-850 dark:text-white focus:outline-none"
                  >
                    {medicines?.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.strength})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Lot Compound Batch Link</label>
                  {chosenMedicine && chosenMedicine.batches && chosenMedicine.batches.length > 0 ? (
                    <select
                      value={selectedBatchNo}
                      onChange={(e) => setSelectedBatchNo(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-950 text-slate-855 dark:text-white focus:outline-none"
                    >
                      {chosenMedicine.batches.map((b) => (
                        <option key={b.batchNumber} value={b.batchNumber}>
                          {b.batchNumber} (Expires: {b.expiryDate})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="flex items-center gap-1.5 p-2 bg-rose-500/5 text-rose-500 text-[11px] rounded border border-rose-500/10">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Configure a batch lot first for this drug under medicines.</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Single generation tab form */}
              {activeTab === "single" && (
                <form onSubmit={handleSingleSubmit} className="space-y-4 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Unique Packaging Serial ID</label>
                    <div className="relative">
                      <Hash className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="SN-XXXX"
                        value={serialNumber}
                        onChange={(e) => setSerialNumber(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-950 text-slate-850 dark:text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-cyan-500/5 dark:bg-slate-900/30 rounded-xl border border-slate-100 dark:border-slate-850/50">
                    <div>
                      <h4 className="text-xs font-bold text-slate-700 dark:text-slate-350 flex items-center gap-1">
                        Cryptographic Legitimacy Check
                      </h4>
                      <p className="text-[10px] text-slate-400">Generate counterfeit tags to test scanners</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={isGenuine} 
                        onChange={(e) => setIsGenuine(e.target.checked)} 
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-300 dark:bg-slate-850 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:height-4 after:width-4 after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-500"></div>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={generateSingleMutation.isPending || !selectedBatchNo}
                    className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-40 transition-all flex items-center justify-center gap-1.5"
                  >
                    {generateSingleMutation.isPending ? "Generating Token..." : "Register Serial Token"}
                  </button>
                </form>
              )}

              {/* Bulk generation tab form */}
              {activeTab === "bulk" && (
                <form onSubmit={handleBulkSubmit} className="space-y-4 pt-1">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Units (Max 100)</label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={bulkCount}
                        onChange={(e) => setBulkCount(Number(e.target.value))}
                        className="w-full p-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-950 text-slate-850 dark:text-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Start Serial Prefix</label>
                      <input
                        type="text"
                        placeholder="SN-XXX"
                        value={bulkStartSerial}
                        onChange={(e) => setBulkStartSerial(e.target.value)}
                        className="w-full p-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white/40 dark:bg-slate-950 text-slate-850 dark:text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-cyan-500/5 dark:bg-slate-900/30 rounded-xl border border-slate-100 dark:border-slate-850/50">
                    <div>
                      <h4 className="text-xs font-bold text-slate-700 dark:text-slate-350 flex items-center gap-1">
                        Cryptographic Legitimacy Check
                      </h4>
                      <p className="text-[10px] text-slate-400">Mark all dynamic tags as authentic</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={isGenuine} 
                        onChange={(e) => setIsGenuine(e.target.checked)} 
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-300 dark:bg-slate-850 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:height-4 after:width-4 after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-500"></div>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={generateBulkMutation.isPending || !selectedBatchNo}
                    className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-600 hover:to-sky-600 text-white font-bold text-xs rounded-xl shadow-lg cursor-pointer disabled:opacity-40 transition-all flex items-center justify-center gap-1.5"
                  >
                    {generateBulkMutation.isPending ? "Generating Bulk Lot..." : "Generate Bulk Labels"}
                  </button>
                </form>
              )}

            </div>
          )}
        </div>

        {/* QR listings register */}
        <div className="glass-card rounded-2xl p-5 lg:col-span-7 flex flex-col justify-between" id="qr-codes-list-container">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h3 className="font-bold text-slate-805 dark:text-white text-base">PharmaShield Authenticator Registry</h3>
                <p className="text-xs text-slate-400">Total serialized tracking packages on ledger</p>
              </div>

              <div className="relative shrink-0 w-full sm:w-auto">
                <Search className="absolute left-2 top-1 w-3.5 h-3.5 text-slate-408" />
                <input
                  type="text"
                  placeholder="Filter keys..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-7 pr-3 py-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] rounded bg-white/40 text-slate-850 dark:text-white focus:outline-none w-full"
                />
              </div>
            </div>

            {isLoadingQR ? (
              <div className="text-center p-10">
                <div className="w-8 h-8 border-3 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
              </div>
            ) : !filteredQRs || filteredQRs.length === 0 ? (
              <div className="text-center py-10 opacity-70 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                <Inbox className="w-8 h-8 mx-auto text-slate-400" />
                <p className="text-xs font-bold mt-2">No serialization keys match query filter.</p>
              </div>
            ) : (
              <div className="max-h-[460px] overflow-y-auto space-y-2 pr-1 font-mono text-[11px]">
                {filteredQRs.map((qr) => (
                  <div 
                    key={qr.id} 
                    className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-3 rounded-xl bg-white/40 dark:bg-slate-900/30 border border-slate-100 dark:border-slate-850/50 gap-3"
                  >
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-1.5 flex-wrap">
                        <span>{qr.id}</span>
                        <span className={`px-1 rounded text-[8px] tracking-wide font-extrabold ${
                          qr.isGenuine 
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' 
                            : 'bg-rose-500/10 text-rose-650'
                        }`}>
                          {qr.isGenuine ? "GENUINE" : "FAILED/FAKE"}
                        </span>
                        <span className="text-slate-400 text-[9px] font-normal font-sans">
                          (Scanned: {qr.scanCount} times)
                        </span>
                      </div>

                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                        <span className="font-sans font-bold text-slate-700 dark:text-slate-350">{qr.medicineName}</span>
                        <span>Lot: {qr.batchNumber}</span>
                        <span>S/N: {qr.serialNumber}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => downloadQRLabel(qr)}
                      className="p-1.5 px-3 self-end sm:self-auto text-xs font-bold bg-cyan-500/10 text-cyan-500 hover:text-white hover:bg-cyan-500 rounded-lg cursor-pointer transition-all flex items-center gap-1 text-[10px]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Sticker
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 p-3 bg-slate-500/5 dark:bg-slate-900/10 rounded-xl border border-slate-200/40 dark:border-slate-800/20 text-[10px] text-slate-520 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-500 shrink-0" />
            <span className="leading-relaxed">Downloaded stickers can be custom printed and scanned using cell cameras to verify dynamic supply chain logs directly on this platform.</span>
          </div>
        </div>

      </div>
    </div>
  );
}
