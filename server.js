import dotenv from "dotenv";
dotenv.config();
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import QRCode from "qrcode";
import crypto from "crypto";
import {sendMail} from "./emailService.js";
import jwt from "jsonwebtoken";
import { protect, authorize } from "./middleware/auth.js";



const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In-memory Database state
const users = [
  {
  id: "usr-3",
  name: "John Consumer",
  email: "user@pharmashield.com",
  password: "user",
  role: "user",
  createdAt: new Date().toISOString()
},
  {
    id: "usr-1",
    name: "Dr. Sarah Jenkins",
    email: "admin@pharmashield.com",
    password: "admin", // simple auth
    role: "admin",
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "usr-2",
    name: "Pfizer Logistics",
    email: "mfg@pfizer.com",
    password: "pfizer",
    role: "manufacturer",
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  }
];

let manufacturers = [
  {
    id: "mfg-1",
    name: "Pfizer Inc.",
    licenseNumber: "LIC-US-992813",
    country: "United States",
    email: "supplychain@pfizer.com",
    phone: "+1-800-879-3477",
    address: "235 East 42nd Street, New York, NY",
    status: "active",
    createdAt: new Date(Date.now() - 100 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "mfg-2",
    name: "GlaxoSmithKline plc (GSK)",
    licenseNumber: "LIC-UK-482910",
    country: "United Kingdom",
    email: "global.support@gsk.com",
    phone: "+44-20-8990-9000",
    address: "980 Great West Road, Brentford, Middlesex",
    status: "active",
    createdAt: new Date(Date.now() - 95 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "mfg-3",
    name: "Novartis AG",
    licenseNumber: "LIC-CH-552899",
    country: "Switzerland",
    email: "info.swiss@novartis.com",
    phone: "+41-61-324-1111",
    address: "Lichtstrasse 35, Basel",
    status: "active",
    createdAt: new Date(Date.now() - 80 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "mfg-4",
    name: "AstraZeneca plc",
    licenseNumber: "LIC-UK-773822",
    country: "United Kingdom",
    email: "quality@astrazeneca.com",
    phone: "+44-20-3749-5000",
    address: "1 Francis Crick Avenue, Cambridge",
    status: "active",
    createdAt: new Date(Date.now() - 50 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "mfg-5",
    name: "Sandoz Pharmaceuticals",
    licenseNumber: "LIC-DE-110293",
    country: "Germany",
    email: "qa@sandoz.com",
    phone: "+49-8024-4760",
    address: "Industriestrasse 25, Holzkirchen",
    status: "inactive",
    createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString()
  }
];

let medicines = [
  {
    id: "med-1",
    name: "Lipitor",
    genericName: "Atorvastatin Calcium",
    manufacturerId: "mfg-1",
    manufacturerName: "Pfizer Inc.",
    dosageForm: "Tablet",
    strength: "20mg",
    isUsed: false,
    usedAt: null,
    description: "Cholesterol-lowering medication used to reduce the risk of heart attack and stroke.",
    batches: [
      { batchNumber: "B-LIP20-001", manufacturingDate: "2025-01-10", expiryDate: "2027-01-10", quantity: 5000 },
      { batchNumber: "B-LIP20-002", manufacturingDate: "2025-04-15", expiryDate: "2027-04-15", quantity: 7500 }
    ],
    createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "med-2",
    name: "Amoxil",
    genericName: "Amoxicillin Trihydrate",
    manufacturerId: "mfg-2",
    manufacturerName: "GlaxoSmithKline plc (GSK)",
    dosageForm: "Capsule",
    strength: "500mg",
    isUsed: false,
    usedAt: null,
    description: "Broad-spectrum penicillin antibiotic used to treat bacterial infections.",
    batches: [
      { batchNumber: "B-AMX50-101", manufacturingDate: "2024-11-20", expiryDate: "2026-11-20", quantity: 12000 },
      { batchNumber: "B-AMX50-EXP", manufacturingDate: "2023-01-01", expiryDate: "2025-01-01", quantity: 3000 } // expired!
    ],
    createdAt: new Date(Date.now() - 55 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "med-3",
    name: "Ventolin HFA",
    genericName: "Albuterol Sulfate",
    manufacturerId: "mfg-2",
    manufacturerName: "GlaxoSmithKline plc (GSK)",
    dosageForm: "Syrup",
    strength: "100mcg",
    isUsed: false,
    usedAt: null,
    description: "Bronchodilator that relaxes muscles in the airways and increases air flow to the lungs.",
    batches: [
      { batchNumber: "B-VEN10-333", manufacturingDate: "2025-02-05", expiryDate: "2027-02-05", quantity: 4000 }
    ],
    createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: "med-4",
    name: "Gleevec",
    genericName: "Imatinib Mesylate",
    manufacturerId: "mfg-3",
    manufacturerName: "Novartis AG",
    dosageForm: "Tablet",
    strength: "400mg",
    isUsed: false,
    usedAt: null,
    description: "Targeted therapy prescription medicine used to treat certain types of leukemia.",
    batches: [
      { batchNumber: "B-GLE40-777", manufacturingDate: "2024-08-12", expiryDate: "2026-08-12", quantity: 1500 }
    ],
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  }
];

let qrCodes = [
  // Genuine Active Lipitor QR code
  {
    id: "QR-LIP-A102",
    medicineId: "med-1",
    medicineName: "Lipitor",
    manufacturerName: "Pfizer Inc.",
    batchNumber: "B-LIP20-001",
    serialNumber: "SN-93810291",
    isGenuine: true,
    expiryDate: "2027-01-10",

    manufacturingDate: "2025-01-10",
    downloadUrl: "#",
    scanCount: 0,
    status: "active",
    createdAt: "2025-01-12T14:22:00.000Z"
  },
  // Genuine Active Amoxil QR code
  {
    id: "QR-AMX-B505",
    medicineId: "med-2",
    medicineName: "Amoxil",
    manufacturerName: "GlaxoSmithKline plc (GSK)",
    batchNumber: "B-AMX50-101",
    serialNumber: "SN-10293812",
    isGenuine: true,
    expiryDate: "2026-11-20",
    manufacturingDate: "2024-11-20",
    downloadUrl: "#",
    scanCount: 0,
    status: "active",
    createdAt: "2024-11-22T09:15:00.000Z"
  },
  // Genuine Expired Medicine QR code
  {
    id: "QR-AMX-EXPD",
    medicineId: "med-2",
    medicineName: "Amoxil",
    manufacturerName: "GlaxoSmithKline plc (GSK)",
    batchNumber: "B-AMX50-EXP",
    serialNumber: "SN-48201938",
    isGenuine: true,
    expiryDate: "2025-01-01",
    manufacturingDate: "2023-01-01",
    downloadUrl: "#",
    scanCount: 0,
    status: "expired",
    createdAt: "2023-01-05T11:00:00.000Z"
  },
  // Active Gleevec QR code
  {
    id: "QR-GLE-C777",
    medicineId: "med-4",
    medicineName: "Gleevec",
    manufacturerName: "Novartis AG",
    batchNumber: "B-GLE40-777",
    serialNumber: "SN-77382910",
    isGenuine: true,
    expiryDate: "2026-08-12",
    manufacturingDate: "2024-08-12",
    downloadUrl: "#",
    scanCount: 0,
    status: "active",
    createdAt: "2024-08-15T08:30:00.000Z"
  }
];

let scanLogs = [
  {
    id: "log-1",
    qrId: "QR-LIP-A102",
    medicineName: "Lipitor",
    batchNumber: "B-LIP20-001",
    serialNumber: "SN-93810291",
    timestamp: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    location: "Chicago, IL, USA",
    device: "iPhone 14 Pro (Safari)",
    isGenuine: true,
    scanStatus: "genuine"
  },
  {
    id: "log-2",
    qrId: "QR-AMX-EXPD",
    medicineName: "Amoxil",
    batchNumber: "B-AMX50-EXP",
    serialNumber: "SN-48201938",
    timestamp: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
    location: "Houston, TX, USA",
    device: "Chrome / Samsung Galaxy S23",
    isGenuine: true,
    scanStatus: "expired"
  },
  {
    id: "log-3",
    qrId: "QR-UNKNOWN-FAKE1",
    medicineName: "Counterfeit Lipitor (Lookalike)",
    batchNumber: "B-LIP20-001",
    serialNumber: "SN-93xxFAKE",
    timestamp: new Date(Date.now() - 14 * 3600 * 1000).toISOString(),
    location: "New York, NY, USA",
    device: "Chrome / Android Pixel 7",
    isGenuine: false,
    scanStatus: "fake"
  },
  {
    id: "log-4",
    qrId: "QR-AMX-B505",
    medicineName: "Amoxil",
    batchNumber: "B-AMX50-101",
    serialNumber: "SN-10293812",
    timestamp: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
    location: "London, UK",
    device: "Mobile Safari / iPad Pro",
    isGenuine: true,
    scanStatus: "genuine"
  }
];

let fakeReports = [
  {
    id: "rep-1",
    qrId: "QR-UNKNOWN-FAKE1",
    medicineName: "Lipitor Lookalike",
    batchNumber: "B-LIP20-001",
    serialNumber: "SN-93xxFAKE",
    description: "Purchased from a local flea pharmacy. Packaging seal is broken, and pills look slightly smaller and disintegrate easily compared to my regular prescribed Lipitor tablets.",
    reporterEmail: "patient.care@example.com",
    reporterPhone: "+1-312-555-0192",
    location: "Chicago Pharmacy Outlet",
    createdAt: new Date(Date.now() - 13 * 3600 * 1000).toISOString(),
    status: "reviewing"
  },
  {
    id: "rep-2",
    qrId: "QR-AMX-EXPD",
    medicineName: "Expired Amoxil",
    batchNumber: "B-AMX50-EXP",
    serialNumber: "SN-48201938",
    description: "The chemist gave me an expired antibiotic batch. Scan shows expired since Jan 2025. Please investigate chemical shelf-life violation.",
    reporterEmail: "john.doe@example.com",
    createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
    status: "pending"
  }
];

// In-memory OTP storage
// key is qrId + ":" + (phone or email)
const otpStorage = new Map();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // 1. Authentication Endpoints
  app.post("/api/auth/register", (req, res) => {
    const { name, email, password, role } = req.body;
    console.log("Registration attempt:", { name, email, role });
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: "Missing required register fields" });
    }
    const exists = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      return res.status(400).json({ error: "User with this email already exists" });
    }
    const newUser = {
      id: `usr-${users.length + 1}`,
      name,
      email,
      password,
      role: role || 'user',
      createdAt: new Date().toISOString()
    };
    users.push(newUser);
    
    // Return mock token
    const { password: _, ...userWithoutPass } = newUser;
    const token = jwt.sign(
  {
    id: newUser.id,
    email: newUser.email,
    role: newUser.role
  },
  process.env.JWT_SECRET,
  {
    expiresIn: process.env.JWT_EXPIRES_IN
  }
);
    res.status(201).json({
      user: userWithoutPass,
      token: token,
      refreshToken: `mock-refresh-token-${newUser.id}`
    });
  });

  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password credentials" });
    }
    
    const { password: _, ...userWithoutPass } = user;
    const token = jwt.sign(
  {
    id: user.id,
    email: user.email,
    role: user.role
  },
  process.env.JWT_SECRET,
  {
    expiresIn: process.env.JWT_EXPIRES_IN
  }
);
    res.json({
      user: userWithoutPass,
      token: token,
      refreshToken: `mock-refresh-token-${user.id}`
    });
  });

  app.post("/api/auth/refresh", (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken || !refreshToken.startsWith("mock-refresh-token-")) {
      return res.status(401).json({ error: "Invalid refresh token" });
    }
    const userId = refreshToken.replace("mock-refresh-token-", "");
    const user = users.find(u => u.id === userId);
    if (!user) {
      return res.status(401).json({ error: "User session not found" });
    }
    const token = jwt.sign(
  {
    id: user.id,
    email: user.email,
    role: user.role
  },
  process.env.JWT_SECRET,
  {
    expiresIn: process.env.JWT_EXPIRES_IN
  }
);
    res.json({
      token: token,
      refreshToken: `mock-refresh-token-${user.id}`
    });
  });

  app.post("/api/auth/logout", (req, res) => {
    res.json({ success: true, message: "Logged out successfully" });
  });


  // 2. Manufacturers CRUD Endpoints
  app.get("/api/manufacturers",protect,authorize("admin","manufacturer"), (req, res) => {
    const { search, limit, page } = req.query;
    let list = [...manufacturers];

    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(m => m.name.toLowerCase().includes(q) || m.country.toLowerCase().includes(q) || m.licenseNumber.toLowerCase().includes(q));
    }

    // Standard pagination details
    const pageNum = parseInt(String(page || "1"), 10);
    const limitNum = parseInt(String(limit || "10"), 10);
    const startIndex = (pageNum - 1) * limitNum;
    const paginated = list.slice(startIndex, startIndex + limitNum);

    res.json({
      data: paginated,
      pagination: {
        total: list.length,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(list.length / limitNum)
      }
    });
  });

  app.post("/api/manufacturers",protect,authorize("admin"), (req, res) => {
    const { name, licenseNumber, country, email, phone, address, status } = req.body;
    if (!name || !licenseNumber) {
      return res.status(400).json({ error: "Name and License Number are required" });
    }
    const newMfg = {
      id: `mfg-${Date.now()}`,
      name,
      licenseNumber,
      country: country || "Unknown",
      email: email || "",
      phone: phone || "",
      address: address || "",
      status: status || "active",
      createdAt: new Date().toISOString()
    };
    manufacturers.push(newMfg);
    res.status(201).json(newMfg);
  });

  app.put("/api/manufacturers/:id",protect,authorize("admin"), (req, res) => {
    const { id } = req.params;
    const index = manufacturers.findIndex(m => m.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Manufacturer not found" });
    }
    const updated = { ...manufacturers[index], ...req.body, id }; // retain original id
    manufacturers[index] = updated;
    res.json(updated);
  });

  app.delete("/api/manufacturers/:id",protect,authorize("admin"), (req, res) => {
    const { id } = req.params;
    const index = manufacturers.findIndex(m => m.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Manufacturer not found" });
    }
    manufacturers = manufacturers.filter(m => m.id !== id);
    res.json({ success: true, message: "Manufacturer deleted successfully" });
  });


  // 3. Medicines CRUD Endpoints (including batches)
  app.get("/api/medicines", (req, res) => {
    const { search } = req.query;
    let list = [...medicines];

    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(m => m.name.toLowerCase().includes(q) || m.genericName.toLowerCase().includes(q) || m.manufacturerName.toLowerCase().includes(q));
    }

    res.json(list);
  });

  app.post("/api/medicines",protect, authorize("manufacturer"), (req, res) => {
    const { name, genericName, manufacturerId, dosageForm, strength, description, batches } = req.body;
    if (!name || !genericName || !manufacturerId) {
      return res.status(400).json({ error: "Name, generic name, and manufacturer are required" });
    }

    // Lookup manufacturer name
    const mfg = manufacturers.find(m => m.id === manufacturerId);
    const manufacturerName = mfg ? mfg.name : "Unknown Manufacturer";

    const newMed = {
      id: `med-${medicines.length + 1}`,
      name,
      genericName,
      manufacturerId,
      manufacturerName,
      dosageForm: dosageForm || "Tablet",
      strength: strength || "500gm",
      description: description || "",
      batches: batches || [],
      createdAt: new Date().toISOString()
    };
    medicines.push(newMed);
    res.status(201).json(newMed);
  });

  app.put("/api/medicines/:id", protect, authorize("manufacturer"),(req, res) => {
    const { id } = req.params;
    const index = medicines.findIndex(m => m.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Medicine not found" });
    }

    const mfgId = req.body.manufacturerId;
    let manufacturerName = medicines[index].manufacturerName;
    if (mfgId) {
      const mfg = manufacturers.find(m => m.id === mfgId);
      if (mfg) {
        manufacturerName = mfg.name;
      }
    }

    const updated = {
      ...medicines[index],
      ...req.body,
      manufacturerName,
      id
    };
    medicines[index] = updated;
    res.json(updated);
  });

  app.delete("/api/medicines/:id", protect, authorize("manufacturer"),(req, res) => {
    const { id } = req.params;
    const index = medicines.findIndex(m => m.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Medicine not found" });
    }
    medicines = medicines.filter(m => m.id !== id);
    res.json({ success: true, message: "Medicine deleted successfully" });
  });


  // 4. QR Management Endpoints
  // POST /api/qr/generate -> single QR code
  app.post("/api/qr/generate",protect, authorize("manufacturer"), async (req, res) => {
    const { medicineId, batchNumber, serialNumber, isGenuine } = req.body;
    if (!medicineId || !batchNumber || !serialNumber) {
      return res.status(400).json({ error: "Medicine, Batch, and Serial Number are required" });
    }

    const med = medicines.find(m => m.id === medicineId);
    if (!med) {
      return res.status(404).json({ error: "Medicine not found" });
    }

    const batch = med.batches.find(b => b.batchNumber === batchNumber);

    const qrId = `QR-${med.name.substring(0,3).toUpperCase()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    
    // Check if duplicate QR exists
    if (qrCodes.some(q => q.id === qrId)) {
      return res.status(400).json({ error: "A QR Code with this serial parameters already exists" });
    }

    const newQr = {
      id: qrId,
      medicineId,
      medicineName: med.name,
      manufacturerName: med.manufacturerName,
      batchNumber,
      serialNumber,
      isGenuine: isGenuine !== undefined ? isGenuine : true,
      expiryDate: batch ? batch.expiryDate : "2027-12-31",
      manufacturingDate: batch ? batch.manufacturingDate : "2025-01-01",
      downloadUrl: "#",
      isUsed: false,
      usedAt: null,
      scanCount: 0,
      status: "active",
      createdAt: new Date().toISOString()
    };
    const imageBase64 = await QRCode.toDataURL(newQr.id, {
     width: 300,
     margin: 2,
     color: { dark: "#0e172a", light: "#ffffff" }
    });

newQr.downloadUrl = imageBase64; 

    qrCodes.push(newQr);
    res.status(201).json(newQr);
  });

  // POST /api/qr/generate/bulk -> bulk QR codes
  app.post("/api/qr/generate/bulk",protect, authorize("manufacturer"), async (req, res) => {
    const { medicineId, batchNumber, count, startSerialNumber, isGenuine } = req.body;
    if (!medicineId || !batchNumber || !count) {
      return res.status(400).json({ error: "Medicine, Batch, and count are required" });
    }

    const med = medicines.find(m => m.id === medicineId);
    if (!med) {
      return res.status(404).json({ error: "Medicine not found" });
    }

    const batch = med.batches.find(b => b.batchNumber === batchNumber);
    const amount = Math.min(parseInt(count, 10), 100); // safety cap to prevent CPU exhaustion
    const prefix = startSerialNumber || `SN-${Math.floor(Math.random() * 89999 + 10000)}`;
    const newlyGenerated = [];
    for (let i = 0; i < amount; i++) {
      const serial = `${prefix}-${1000 + i}`;
      const qrId = `QR-${med.name.substring(0,3).toUpperCase()}-${1000 + i}`;

      const newQr = {
        id: qrId,
        medicineId,
        medicineName: med.name,
        manufacturerName: med.manufacturerName,
        batchNumber,
        serialNumber: serial,
        isGenuine: isGenuine !== undefined ? isGenuine : true,
        expiryDate: batch ? batch.expiryDate : "2027-12-31",
        manufacturingDate: batch ? batch.manufacturingDate : "2025-01-01",
        downloadUrl: "#",
        isUsed: false,
        usedAt: null,
        scanCount: 0,
        status: "active",
        createdAt: new Date().toISOString()
      };
 const imageBase64 = await QRCode.toDataURL(newQr.id, {
     width: 300,
     margin: 2,
     color: { dark: "#0e172a", light: "#ffffff" }
    });

newQr.downloadUrl = imageBase64; 
      qrCodes.push(newQr);
      newlyGenerated.push(newQr);
    }

    res.status(201).json({
      message: `Bulk generated ${newlyGenerated.length} QR codes successfully`,
      data: newlyGenerated
    });
  });

  // GET /api/qr/:qrId -> retrieve specifics of a QR code
  app.get("/api/qr/:qrId", (req, res) => {
    const { qrId } = req.params;
    const qr = qrCodes.find(q => q.id === qrId);
    if (!qr) {
      return res.status(404).json({ error: "QR code token not found in the PharmaShield supply-chain register" });
    }
    res.json(qr);
  });


  // 5. Verification Module (Camera verification, OTP)
  // POST /api/verify/scan
  app.post("/api/verify/scan", (req, res) => {
    const { qrId, location, device } = req.body;
    if (!qrId) {
      return res.status(400).json({ error: "QR Code identifier is required for verification" });
    }

    const qr = qrCodes.find(q => q.id === qrId);
    
    // Device & location metadata fallbacks
    const loc = location || "Unknown Region";
    const dev = device || "Mobile Scanner (PharmaShield App)";


    if (!qr) {
      // Unregistered = fake
      const failedScanLog = {
        id: `log-${scanLogs.length + 1}`,
        qrId,
        medicineName: "Unknown Suspected Counterfeit Product",
        batchNumber: "UNKNOWN",
        serialNumber: "UNKNOWN",
        timestamp: new Date().toISOString(),
        location: loc,
        device: dev,
        isGenuine: false,
        scanStatus: "fake"
      };
      scanLogs.unshift(failedScanLog);
      return res.json({
        isGenuine: false,
        scanStatus: "fake",
        message: "Danger! This QR Code is unregistered and exists in no verified pharmaceutical manufacturer logs.",
        scanLog: failedScanLog
      });
    }

    // ✅ USED CHECK — must be AFTER the !qr guard, not inside it
    if (qr.isUsed) {
      const usedScanLog = {
        id: `log-${scanLogs.length + 1}`,
        qrId: qr.id,
        medicineName: qr.medicineName,
        batchNumber: qr.batchNumber,
        serialNumber: qr.serialNumber,
        timestamp: new Date().toISOString(),
        location: loc,
        device: dev,
        isGenuine: false,
        scanStatus: "used"
      };
      scanLogs.unshift(usedScanLog);
      return res.json({
        isGenuine: false,
        scanStatus: "used",
        message: "This QR code has already been verified and consumed. Possible counterfeit copy detected.",
        usedAt: qr.usedAt,
        scanLog: usedScanLog
      });
    }

    qr.scanCount += 1;

    let finalStatus = (qr.isGenuine ? "genuine" : "fake");

    if (!qr.isGenuine) {
      finalStatus = "fake";
    } else {
      const expDate = new Date(qr.expiryDate);
      if (expDate < new Date()) {
        finalStatus = "expired";
        qr.status = "expired";
      }
    }

    const successScanLog = {
      id: `log-${scanLogs.length + 1}`,
      qrId: qr.id,
      medicineName: qr.medicineName,
      batchNumber: qr.batchNumber,
      serialNumber: qr.serialNumber,
      timestamp: new Date().toISOString(),
      location: loc,
      device: dev,
      isGenuine: qr.isGenuine,
      scanStatus: finalStatus
    };
    scanLogs.unshift(successScanLog);

    res.json({
      qrDetails: qr,
      isGenuine: qr.isGenuine,
      scanStatus: finalStatus,
      scanLog: successScanLog
    });
  });

  // POST /api/verify/otp/send -> triggers verification with simulation
  app.post("/api/verify/otp/send", (req, res) => {
    const { phone, email, qrId } = req.body;
    console.log("OTP verification request received for QR:", qrId, "Contact:", phone || email);
    if (!qrId || (!phone && !email)) {
      return res.status(400).json({ error: "QR Code ID and either phone or email are required" });
    }

    const key = `${qrId}:${phone || email}`;
    const code = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit random code
    otpStorage.set(key, {
      code,
      expires: Date.now() + 5 * 60 * 1000 // expires in 5 minutes
    });

    sendMail(email, "Your PharmaShield OTP Code", `Your 6-digit OTP code is: ${code}`);

    // Provide the OTP code directly in response object so application can easily simulate and read it
    res.json({
      success: true,
      message: `A secure 6-digit dynamic OTP verification code has been dispatched.`,
      expiresIn: "5 minutes"
    });
  });

  // POST /api/verify/otp/confirm
  app.post("/api/verify/otp/confirm", (req, res) => {
    const { otpCode, phone, email, qrId } = req.body;
    if (!otpCode || !qrId || (!phone && !email)) {
      return res.status(400).json({ error: "Missing verification parameters" });
    }

    const key = `${qrId}:${phone || email}`;
    const saved = otpStorage.get(key);

    if (!saved) {
      return res.status(400).json({ error: "Verification session expired or never requested" });
    }

    if (Date.now() > saved.expires) {
      otpStorage.delete(key);
      return res.status(400).json({ error: "Verification code has expired. Please request a new one." });
    }

    if (saved.code !== otpCode) {
      return res.status(400).json({ error: "Incorrect OTP verification code" });
    }

    // Successful confirmation
   otpStorage.delete(key);

// Mark QR as used so it can't be re-verified
const qr = qrCodes.find(q => q.id === qrId);
if (qr) {
  qr.isUsed = true;
  qr.usedAt = new Date().toISOString();
  qr.status = "used";
}

res.json({
  success: true,
  message: "Dynamic supply chain authentication credentials confirmed. Product authenticated completely."
});
  });


  // 6. Counterfeit Reporting Endpoints
  // POST /api/report/fake
  app.post("/api/report/fake", (req, res) => {
    const { qrId, medicineName, batchNumber, serialNumber, description, reporterEmail, reporterPhone, location } = req.body;
    if (!description || !reporterEmail) {
      return res.status(400).json({ error: "Description and Reporter Email are required to lodge an official report." });
    }

    const newReport = {
      id: `rep-${fakeReports.length + 1}`,
      qrId: qrId || "QR-SUSPECTED",
      medicineName: medicineName || "Suspected Medication",
      batchNumber: batchNumber || "UNKNOWN",
      serialNumber: serialNumber || "UNKNOWN",
      description,
      reporterEmail,
      reporterPhone,
      location: location || "Unknown Location",
      createdAt: new Date().toISOString(),
      status: "pending"
    };

    fakeReports.unshift(newReport);
    res.status(201).json(newReport);
  });

  // GET /api/report/list
  app.get("/api/report/list", (req, res) => {
    res.json(fakeReports);
  });


  // 7. Admin Dashboard Stats & Logs
  // GET /api/admin/stats
  app.get("/api/admin/stats", protect, authorize("admin"), (req, res) => {
    const totalMedicines = medicines.length;
    const totalManufacturers = manufacturers.length;
    const totalScans = scanLogs.length;
    const totalReports = fakeReports.length;

    const genuineScans = scanLogs.filter(s => s.isGenuine && s.scanStatus === 'genuine').length;
    const genuineRatio = totalScans > 0 ? parseFloat(((genuineScans / totalScans) * 100).toFixed(1)) : 100;

    // Charts: Over last 7 days
    const scansOverTime = [];
for (let i = 6; i >= 0; i--) {
  const dt = new Date(Date.now() - i * 24 * 3600 * 1000);
  const dateStr = dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const dayStart = new Date(dt).setHours(0,0,0,0);
  const dayEnd = new Date(dt).setHours(23,59,59,999);
  const dayLogs = scanLogs.filter(l => {
    const t = new Date(l.timestamp).getTime();
    return t >= dayStart && t <= dayEnd;
  });
  scansOverTime.push({
    date: dateStr,
    genuine: dayLogs.filter(l => l.scanStatus === "genuine").length,
    fake: dayLogs.filter(l => l.scanStatus === "fake").length
  });
}

    // Dosage Form distribution
    const formCounts = {};
    medicines.forEach(m => {
      formCounts[m.dosageForm] = (formCounts[m.dosageForm] || 0) + 1;
    });
    const dosageFormDistribution = Object.keys(formCounts).map(form => ({
      name: form,
      value: formCounts[form]
    }));

    const responseData = {
      totalMedicines,
      totalManufacturers,
      totalScans,
      totalReports,
      genuineRatio,
      scansOverTime,
      dosageFormDistribution,
      recentScans: scanLogs.slice(0, 10),
      recentReports: fakeReports.slice(0, 10)
    };

    res.json(responseData);
  });

  // GET /api/admin/qr/list
  app.get("/api/admin/qr/list", protect, authorize("admin","manufacturer"), (req, res) => {
    res.json(qrCodes);
  });


  // 8. Serving Frontend Assets / SPA fallbacks
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PharmaShield full-stack backend active on port ${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Failed to start server:", err);
});
