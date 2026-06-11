import React, { useState, useEffect, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiVerification, apiQR } from "../lib/api.js";
import { Html5QrcodeScanner } from "html5-qrcode";
import { 
  Camera, 
  MapPin, 
  Smartphone, 
  ShieldCheck, 
  AlertTriangle, 
  AlertCircle, 
  SmartphoneNfc, 
  KeyRound, 
  Inbox, 
  ArrowLeft, 
  Activity, 
  CheckCircle, 
  RefreshCw,
  Send,
  LifeBuoy
} from "lucide-react";

export default function VerificationScanningView({ onSwitchTab }) {
  const [step, setStep] = useState("scan");
  const [verificationResult, setVerificationResult] = useState(null);
  const [manualCode, setManualCode] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const scannerRef = useRef(null);

  // OTP Form states
  const [phoneOrEmail, setPhoneOrEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState("");

  const [locationStr, setLocationStr] = useState("");
  const [deviceStr, setDeviceStr] = useState("iPhone 15 Pro (Safari Mobile)");

  // Automatically fetch device IP info fallback dynamically
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const agent = window.navigator.userAgent;
        if (agent.includes("Android")) setDeviceStr("Android Smartphone (PharmaShield Client)");
        else if (agent.includes("iPhone")) setDeviceStr("iOS Smartphone (Mobile Browser App)");
        else setDeviceStr("Desktop Workstation (Chrome Secure)");
      }
    } catch (_) {}
  }, []);


useEffect(() => {
  if (!navigator.geolocation) return;
  
  navigator.geolocation.getCurrentPosition(
    async ({ coords }) => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${coords.latitude}&lon=${coords.longitude}&format=json`
        );
        const data = await res.json();
        const { city, town, village, state, country } = data.address;
        setLocationStr(`${city || town || village || "Unknown"}, ${state || ""}, ${country || ""}`);
      } catch {
        setLocationStr(`${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`);
      }
    },
    () => setLocationStr("Location Denied")
  );
}, []);

  // Scan mutation
  const scanMutation = useMutation({
    mutationFn: apiVerification.scan,
   onSuccess: (data) => {
    setVerificationResult(data);
    if (data.scanStatus === "fake") {
      setStep("result");
    } else if (data.scanStatus === "expired") {
      setStep("result");
    } else if (data.scanStatus === "used") {   
      setStep("result");
    } else {
      setStep("otp_send");
    }
  },
  });

  // OTP triggers
  const otpSendMutation = useMutation({
    mutationFn: apiVerification.sendOtp,
    onSuccess: (res) => {
      setStep("otp_confirm");
    },
    onError: (err) => {
      setOtpError(err.response?.data?.error || "Failed loading OTP session");
    }
  });

  const otpConfirmMutation = useMutation({
    mutationFn: apiVerification.confirmOtp,
    onSuccess: () => {
      setOtpError("");
      setStep("result"); // Auth confirmed! Go to Genuine Screen
    },
    onError: (err) => {
      setOtpError(err.response?.data?.error || "Incorrect validation token code entered");
    }
  });

  // Camera html5-qrcode bootstrap controller
  const startCameraScan = () => {
    setCameraActive(true);
    setOtpError("");
    
    // Defer execution briefly for DOM update
    setTimeout(() => {
      try {
        const scanner = new Html5QrcodeScanner(
          "qr-scanner-element",
          { fps: 15, qrbox: { width: 250, height: 250 } },
          /* verbose= */ false
        );

        scanner.render(
          (decodedText) => {
            // Decoded a QR code string
            scanner.clear();
            setCameraActive(false);
            // Decode potential token ID from URL if formatted
            let parsedText = decodedText;
            if (decodedText.includes("QR-")) {
              const match = decodedText.match(/QR-[A-Z0-9-]+/);
              if (match) parsedText = match[0];
            }
            handleExecuteVerify(parsedText);
          },
          (error) => {
            // ignore scan frame errors
          }
        );
        scannerRef.current = scanner;
      } catch (err) {
        console.error("Camera scanner lock failed:", err);
        setCameraActive(false);
        setOtpError("Hardware camera access could not be acquired. Use manual code lookup.");
      }
    }, 150);
  };

  const stopCameraScan = () => {
    if (scannerRef.current) {
      try {
        scannerRef.current.clear();
      } catch (_) {}
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        try {
          scannerRef.current.clear();
        } catch (_) {}
      }
    };
  }, []);

  const handleExecuteVerify = (code) => {
    if (!code) return;
    scanMutation.mutate({
      qrId: code.trim().toUpperCase(),
      location: locationStr,
      device: deviceStr
    });
  };

  const handleSubmitManual = (e) => {
    e.preventDefault();
    if (!manualCode) return;
    handleExecuteVerify(manualCode);
  };

  const handleSendOtp = (e) => {
    e.preventDefault();
    if (!phoneOrEmail) {
      setOtpError("A telephone or corporate email is required.");
      return;
    }
    otpSendMutation.mutate({
      qrId: verificationResult?.qrDetails?.id || manualCode,
      phone: phoneOrEmail.includes("@") ? undefined : phoneOrEmail,
      email: phoneOrEmail.includes("@") ? phoneOrEmail : undefined
    });
  };

  const handleConfirmOtp = (e) => {
    e.preventDefault();
    if (!otpCode) {
      setOtpError("Please specify the 6-digit confirmation digits.");
      return;
    }
    otpConfirmMutation.mutate({
      qrId: verificationResult?.qrDetails?.id || manualCode,
      otpCode: otpCode.trim(),
      phone: phoneOrEmail.includes("@") ? undefined : phoneOrEmail,
      email: phoneOrEmail.includes("@") ? phoneOrEmail : undefined
    });
  };

  const handleRestart = () => {
    setStep("scan");
    setVerificationResult(null);
    setManualCode("");
    setPhoneOrEmail("");
    setOtpCode("");
    setOtpError("");
    stopCameraScan();
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      
      {/* Step header progress tracker */}
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white flex items-center justify-center gap-2">
          <SmartphoneNfc className="w-6 h-6 text-cyan-500 animate-pulse" />
          PharmaShield Scanner
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
          Cryptographically confirm the legitimacy log of your prescription medications using smart sensors.
        </p>
      </div>

      {/* Main interaction panels */}
      {step === "scan" && (
        <div className="space-y-5" id="step-scan">
          {/* Diagnostic Mock Locations bar */}
          <div className="glass p-3 rounded-xl flex gap-4 text-[10px] text-slate-500 font-mono justify-center flex-wrap">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-cyan-500" />
              GPS: {locationStr}
            </span>
            <span className="flex items-center gap-1">
              <Smartphone className="w-3 h-3 text-cyan-500" />
              OS: {deviceStr}
            </span>
          </div>

          {/* Camera box */}
          <div className="glass-card rounded-2xl p-6 text-center space-y-4 relative overflow-hidden flex flex-col items-center">
            {cameraActive ? (
              <div className="w-full max-w-md space-y-3">
                <div id="qr-scanner-element" className="rounded-xl overflow-hidden bg-slate-900 border border-slate-700"></div>
                <button
                  onClick={stopCameraScan}
                  className="px-4 py-2 text-xs font-semibold bg-rose-500/10 text-rose-500 rounded-lg hover:bg-rose-500/20 cursor-pointer transition-all mx-auto"
                >
                  Terminate Camera
                </button>
              </div>
            ) : (
              <div className="py-8 space-y-4">
                <div 
                  onClick={startCameraScan}
                  className="w-24 h-24 bg-gradient-to-tr from-cyan-500/15 to-sky-500/10 hover:from-cyan-500/20 hover:to-sky-500/15 text-cyan-500 border border-cyan-500/25 rounded-full flex items-center justify-center mx-auto cursor-pointer shadow-lg shadow-cyan-500/5 transition-all hover:scale-105 active:scale-95"
                >
                  <Camera className="w-10 h-10 shrink-0" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white">Aquire Camera Scan</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                    Allow access to align chemical package QR indicators inside scanner lines.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Quick test buttons for easy simulation */}
          <div className="glass p-4 rounded-xl space-y-3 border-cyan-500/10 h-fit" id="simulation-shortcuts">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 justify-center">
              <LifeBuoy className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
              Sandbox Simulation Triggers
            </div>
            <div className="grid grid-cols-3 gap-2 text-[10px] font-mono">
              <button
                onClick={() => handleExecuteVerify("QR-LIP-A102")}
                className="p-2 py-2.5 rounded bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold transition-all text-center cursor-pointer block"
              >
                Lipitor (Genuine)
              </button>
              <button
                onClick={() => handleExecuteVerify("QR-AMX-EXPD")}
                className="p-2 py-2.5 rounded bg-amber-500/5 hover:bg-amber-500/10 border border-amber-500/15 text-amber-600 dark:text-amber-400 font-bold transition-all text-center cursor-pointer block"
              >
                Amoxil (Expired)
              </button>
              <button
                onClick={() => handleExecuteVerify("QR-UNKNOWN-FAKE99")}
                className="p-2 py-2.5 rounded bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/15 text-rose-600 dark:text-rose-400 font-bold transition-all text-center cursor-pointer block"
              >
                Suspected Fake
              </button>
            </div>
          </div>

          <div className="text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <span className="h-[1px] w-12 bg-slate-200 dark:bg-slate-800"></span>
            <span>Or Enter Manually</span>
            <span className="h-[1px] w-12 bg-slate-200 dark:bg-slate-800"></span>
          </div>

          {/* Manual Input form */}
          <form onSubmit={handleSubmitManual} className="flex gap-2">
            <input
              type="text"
              placeholder="Type QR Token e.g., QR-LIP-A102, QR-GLE-C777..."
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/40 text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500 text-slate-850 dark:text-white"
            />
            <button
              type="submit"
              disabled={scanMutation.isPending || !manualCode}
              className="px-5 bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50 transition-all flex items-center gap-1.5 shrink-0"
            >
              {scanMutation.isPending ? (
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : "Authenticate"}
            </button>
          </form>

          {otpError && (
            <p className="text-xs text-center text-rose-500 font-medium bg-rose-500/5 p-2 rounded-lg border border-rose-500/10">
              {otpError}
            </p>
          )}
        </div>
      )}

      {/* STEP 2: Send OTP */}
      {step === "otp_send" && (
        <form onSubmit={handleSendOtp} className="glass-card rounded-2xl p-6 space-y-5" id="step-otp-send">
          <div className="flex gap-4 items-start pb-4 border-b border-slate-100 dark:border-slate-850/60">
            <div className="p-3 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 rounded-xl h-fit">
              <KeyRound className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white leading-tight">Patient Compliance Authorization</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Product registered to {verificationResult?.qrDetails?.manufacturerName}. Request dynamic OTP to unlock serial certification.
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-350 bg-slate-50/50 dark:bg-slate-900/20 p-3.5 rounded-xl border border-slate-100 dark:border-slate-850/30">
            <p className="font-semibold text-slate-800 dark:text-white">Active Lot Info Authenticated:</p>
            <div className="grid grid-cols-2 gap-2 mt-2 font-mono text-[11px] leading-relaxed">
              <div>Med: <span className="font-bold">{verificationResult?.qrDetails?.medicineName}</span></div>
              <div>Lot: {verificationResult?.qrDetails?.batchNumber}</div>
              <div>S/N: {verificationResult?.qrDetails?.serialNumber}</div>
              <div>Exp: {verificationResult?.qrDetails?.expiryDate}</div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Secure Patient Contact Info</label>
            <input
              type="text"
              placeholder="+1 555-0199 or patient@email.com"
              value={phoneOrEmail}
              onChange={(e) => setPhoneOrEmail(e.target.value)}
              className="w-full px-4 py-3 text-sm rounded-xl border border-slate-200 dark:border-slate-850 bg-white/40 dark:bg-slate-950 text-slate-850 dark:text-white focus:outline-none"
            />
            <p className="text-[10px] text-slate-400 mt-1 px-1">We transmit a simulated 6-digit SMS pin code verifying physical consumer access.</p>
          </div>

          {otpError && <p className="text-xs text-rose-500 font-medium bg-rose-500/5 p-2 rounded-lg border border-rose-500/10">{otpError}</p>}

          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={handleRestart}
              className="flex-1 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800/40 rounded-xl transition-all cursor-pointer border border-slate-205/60 dark:border-slate-800"
            >
              Restart Scan
            </button>
            <button
              type="submit"
              disabled={otpSendMutation.isPending}
              className="flex-1 py-2.5 bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-40 transition-all flex items-center justify-center gap-1.5"
            >
              {otpSendMutation.isPending ? "Transmitting Code..." : "Receive OTP Passcode"}
            </button>
          </div>
        </form>
      )}

      {/* STEP 3: Confirm OTP */}
      {step === "otp_confirm" && (
        <form onSubmit={handleConfirmOtp} className="glass-card rounded-2xl p-6 space-y-5" id="step-otp-confirm">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mx-auto mb-2">
              <SmartphoneNfc className="w-6 h-6 animate-pulse" />
            </div>
            <h3 className="font-bold text-slate-805 dark:text-white text-lg">Verify Compounding Lock</h3>
            <p className="text-xs text-slate-400">
              Passcode sent to {phoneOrEmail}. Confirm dynamic verification pin.
            </p>
          </div>

          {/* SIMULATED SMS NOTIFICATION ACCENT (Incredibly convenient for checking) */}
          <div className="bg-cyan-500/5 border border-cyan-500/10 rounded-xl p-3 text-center">
  <p className="text-sm">
    OTP has been sent to your email address.
  </p>
  <p className="text-xs text-slate-500 mt-1">
    Check your inbox and spam folder.
  </p>
</div>

          <div>
            <input
              type="text"
              maxLength={6}
              placeholder="Type 6-Digit OTP Code..."
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              className="w-full text-center tracking-[0.5em] font-mono font-extrabold text-xl p-3.5 rounded-xl border border-slate-202 dark:border-slate-850 bg-white/40 dark:bg-slate-950 text-slate-850 dark:text-white focus:outline-none"
            />
          </div>

          {otpError && <p className="text-xs text-rose-500 font-medium text-center bg-rose-500/5 p-2 rounded-lg border border-rose-500/10">{otpError}</p>}

          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={() => setStep("otp_send")}
              className="flex-1 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/40 rounded-xl transition-all cursor-pointer"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={otpConfirmMutation.isPending}
              className="flex-1 py-2.5 bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-600 hover:to-sky-600 text-white font-bold text-xs rounded-xl shadow-lg cursor-pointer disabled:opacity-40 transition-all flex items-center justify-center gap-1.5"
            >
              {otpConfirmMutation.isPending ? "Verifying..." : "Confirm Code Verification"}
            </button>
          </div>
        </form>
      )}

      {/* STEP 4: Results (Genuine, Expired, Fake) */}
      {step === "result" && verificationResult && (
        <div className="space-y-6 animate-zoom-in" id="step-result">
          
          {/* Result visual theme banners based on states */}
          {verificationResult.scanStatus === "genuine" && (
            <div className="glass-card rounded-3xl p-8 border-emerald-500/20 shadow-2xl relative overflow-hidden" id="genuine-result-ui">
              {/* Glow backdrop */}
              <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
              
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/5">
                  <ShieldCheck className="w-10 h-10 animate-bounce" />
                </div>
                <div>
                  <span className="text-[10px] px-2.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-extrabold tracking-widest uppercase">
                    ORIGIN VERIFIED ✅
                  </span>
                  <h3 className="font-sans font-extrabold text-2xl text-slate-800 dark:text-white mt-2">
                    Genuine Clinical Product
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                    This cryptographic QR signature corresponds directly to authentic corporate manufacturing ledger records.
                  </p>
                </div>
              </div>

              {/* Ledger details details */}
              <div className="mt-8 border-t border-slate-100 dark:border-slate-850/60 pt-6 space-y-4 text-xs font-sans">
                <p className="font-bold text-slate-705 dark:text-slate-350">Pharmaceutical Registration Record:</p>
                
                <div className="grid grid-cols-2 gap-x-6 gap-y-3.5 text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                  <div>
                    <span className="font-sans block text-[9px] text-slate-400 uppercase font-bold tracking-wider">MEDICINE BRAND</span>
                    <span className="font-bold text-slate-850 dark:text-slate-100">{verificationResult.qrDetails?.medicineName}</span>
                  </div>
                  <div>
                    <span className="font-sans block text-[9px] text-slate-400 uppercase font-bold tracking-wider">GENERIC FORMULA</span>
                    <span className="font-medium">{verificationResult.qrDetails?.medicineId ? "Atorvastatin Multi" : "Amoxicilin Active"}</span>
                  </div>
                  <div>
                    <span className="font-sans block text-[9px] text-slate-400 uppercase font-bold tracking-wider">LOT CODE</span>
                    <span>{verificationResult.qrDetails?.batchNumber}</span>
                  </div>
                  <div>
                    <span className="font-sans block text-[9px] text-slate-400 uppercase font-bold tracking-wider">SERIAL CODE</span>
                    <span>{verificationResult.qrDetails?.serialNumber}</span>
                  </div>
                  <div>
                    <span className="font-sans block text-[9px] text-slate-400 uppercase font-bold tracking-wider">MANUFACTURE PLANT</span>
                    <span className="font-sans font-medium text-slate-700 dark:text-slate-300">{verificationResult.qrDetails?.manufacturerName}</span>
                  </div>
                  <div>
                    <span className="font-sans block text-[9px] text-slate-400 uppercase font-bold tracking-wider">EXPIRY DATE</span>
                    <span className="text-emerald-500 font-bold">{verificationResult.qrDetails?.expiryDate}</span>
                  </div>
                </div>

                <div className="mt-6 p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl text-[10px] text-emerald-600 dark:text-emerald-400 flex gap-2 items-center">
                  <Activity className="w-4 h-4" />
                  <span>Verified cryptographic ledger chain secure. Product is safe for consumption as prescribed.</span>
                </div>
              </div>
            </div>
          )}

          {verificationResult.scanStatus === "expired" && (
            <div className="glass-card rounded-3xl p-8 border-amber-500/20 shadow-2xl relative overflow-hidden" id="expired-result-ui">
              <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl -mr-16 -mt-16"></div>

              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-full flex items-center justify-center mx-auto shadow-lg">
                  <AlertTriangle className="w-10 h-10 animate-pulse" />
                </div>
                <div>
                  <span className="text-[10px] px-2.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-extrabold tracking-widest uppercase">
                    DANGER: EXPIRES PASSED ⚠️
                  </span>
                  <h3 className="font-sans font-extrabold text-2xl text-slate-805 dark:text-white mt-1">
                    Expired Medication Lot
                  </h3>
                  <p className="text-xs text-rose-500 font-semibold mt-1 max-w-sm mx-auto">
                    This medicine is registered but has exceeded its certified shelf life. DO NOT CONSUME.
                  </p>
                </div>
              </div>

              {/* Ledger details details */}
              <div className="mt-8 border-t border-slate-100 dark:border-slate-850/60 pt-6 space-y-4 text-xs font-sans">
                <p className="font-bold text-slate-705 dark:text-slate-350">Pharmaceutical Registration Record:</p>

                <div className="grid grid-cols-2 gap-x-6 gap-y-3.5 text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                  <div>
                    <span className="font-sans block text-[9px] text-slate-400 uppercase font-bold tracking-wider">MEDICINE BRAND</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{verificationResult.qrDetails?.medicineName}</span>
                  </div>
                  <div>
                    <span className="font-sans block text-[9px] text-slate-400 uppercase font-bold tracking-wider">EXPIRY DATE</span>
                    <span className="text-rose-500 font-extrabold">{verificationResult.qrDetails?.expiryDate} (EXPIRED)</span>
                  </div>
                  <div>
                    <span className="font-sans block text-[9px] text-slate-400 uppercase font-bold tracking-wider">LOT CODE</span>
                    <span>{verificationResult.qrDetails?.batchNumber}</span>
                  </div>
                  <div>
                    <span className="font-sans block text-[9px] text-slate-400 uppercase font-bold tracking-wider">MANUFACTURE PLANT</span>
                    <span className="font-sans font-medium text-slate-700 dark:text-slate-350">{verificationResult.qrDetails?.manufacturerName}</span>
                  </div>
                </div>

                <div className="mt-6 p-3 bg-amber-500/5 border border-amber-500/10 rounded-xl text-[10px] text-amber-600 dark:text-amber-400 flex gap-2 items-center">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Shelf life exceeded. Expired chemical components can disintegrate and become toxic. Dispose safely.</span>
                </div>
              </div>
            </div>
          )}

          {verificationResult.scanStatus === "fake" && (
            <div className="glass-card rounded-3xl p-8 border-rose-500/20 shadow-2xl relative overflow-hidden" id="fake-result-ui">
              <div className="absolute top-0 right-0 w-48 h-48 bg-rose-500/10 rounded-full blur-3xl -mr-16 -mt-16"></div>

              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-rose-500/10 text-rose-500 border border-rose-500/20 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-rose-500/5">
                  <AlertCircle className="w-10 h-10 animate-bounce" />
                </div>
                <div>
                  <span className="text-[10px] px-2.5 py-0.5 rounded bg-rose-500/25 text-rose-600 dark:text-rose-400 font-extrabold tracking-widest uppercase animate-pulse">
                    CRITICAL: FAKE / UNREGISTED 🚨
                  </span>
                  <h3 className="font-sans font-extrabold text-2xl text-slate-805 dark:text-white mt-1">
                    Suspected Counterfeit Alert!
                  </h3>
                  <p className="text-xs text-rose-500 mt-2 font-bold max-w-sm mx-auto leading-relaxed">
                    This QR sequence is NOT present in any official manufacturer listings. This indicates a high likelihood of a fake product.
                  </p>
                </div>
              </div>

              {/* Fail details */}
              <div className="mt-8 border-t border-slate-100/10 dark:border-slate-850/60 pt-6 space-y-4 text-xs font-sans">
                <div className="p-4 bg-rose-500/5 border border-rose-500/10 rounded-xl space-y-2 text-slate-700 dark:text-slate-300">
                  <h4 className="font-bold text-rose-500">Security Team Audit Finding:</h4>
                  <p className="text-[11px] leading-relaxed">
                    A secure blockchain lookup for Code <span className="font-mono font-bold text-rose-500">{verificationResult.scanLog?.qrId || manualCode}</span> returned zero active supply records. This serial lot tag was likely generated externally from a counterfeit center or represents an illicit copy.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-3">
                  <button
                    onClick={() => {
                      if (onSwitchTab) {
                        onSwitchTab("reports");
                      }
                    }}
                    className="flex-1 py-2.5 text-xs font-bold text-center text-white bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-705 rounded-xl cursor-pointer shadow-md transition-all flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-4 h-4" />
                    Lodge Safety Report
                  </button>
                  <button
                    onClick={handleRestart}
                    className="flex-1 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/40 rounded-xl transition-all cursor-pointer border border-slate-205/60 dark:border-slate-800"
                  >
                    Rescan Another Item
                  </button>
                </div>
              </div>
            </div>
          )}

          {verificationResult.scanStatus === "used" && (
  <div className="glass-card rounded-3xl p-8 border-orange-500/20 shadow-2xl relative overflow-hidden">
    <div className="flex flex-col items-center text-center space-y-3">
      <div className="w-16 h-16 rounded-full bg-orange-500/10 flex items-center justify-center">
        <AlertTriangle className="w-8 h-8 text-orange-500" />
      </div>
      <h2 className="text-xl font-extrabold text-orange-500">QR Already Consumed</h2>
      <span className="text-[10px] px-2.5 py-0.5 rounded bg-orange-500/10 text-orange-600 font-extrabold tracking-widest uppercase">
        USED / INVALID
      </span>
      <p className="text-sm text-slate-500 max-w-sm">
        This QR code was already verified and marked as consumed
        {verificationResult.usedAt
          ? ` on ${new Date(verificationResult.usedAt).toLocaleString()}`
          : ""}
        . If you received this item as new, it may be a counterfeit copy.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 pt-3">
                  <button
                    onClick={() => {
                      if (onSwitchTab) {
                        onSwitchTab("reports");
                      }
                    }}
                    className="flex-1 py-2.5 text-xs font-bold text-center text-white bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-705 rounded-xl cursor-pointer shadow-md transition-all flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-4 h-4" />
                    Lodge Safety Report
                  </button>
                  <button
                    onClick={handleRestart}
                    className="flex-1 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/40 rounded-xl transition-all cursor-pointer border border-slate-205/60 dark:border-slate-800"
                  >
                    Rescan Another Item
                  </button>
                </div>
    </div>
  </div>
)}

          {/* Reset button for Genuine/Expired */}
          {verificationResult.scanStatus !== "fake" && (
            <button
              onClick={handleRestart}
              className="w-full py-2.5 text-xs font-extrabold text-slate-700 dark:text-slate-350 bg-white/20 hover:bg-white/30 dark:bg-slate-900 hover:dark:bg-slate-850 rounded-xl transition-all border border-slate-203 dark:border-slate-800 cursor-pointer"
            >
              Examine Another Medicine Lot
            </button>
          )}

        </div>
      )}

    </div>
  );
}
