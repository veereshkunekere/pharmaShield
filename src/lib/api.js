import axios from "axios";

// Standard client-side base configuration
const API = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json"
  }
});

// Interceptor to inject Token dynamically from LocalStorage
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("pharmashield_token");
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Optional automatic logout/refresh interceptor
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = localStorage.getItem("pharmashield_refresh_token");
        if (refreshToken) {
          const res = await axios.post("/api/auth/refresh", { refreshToken });
          const { token } = res.data;
          localStorage.setItem("pharmashield_token", token);
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${token}`;
          }
          return API(originalRequest);
        }
      } catch (refreshErr) {
        // Clear tokens and redirect
        localStorage.removeItem("pharmashield_token");
        localStorage.removeItem("pharmashield_refresh_token");
        localStorage.removeItem("pharmashield_user");
      }
    }
    return Promise.reject(error);
  }
);

export default API;

// Typed API integration endpoints
export const apiAuth = {
  login: async (credentials) => {
    const res = await API.post("/auth/login", credentials);
    return res.data;
  },
  register: async (credentials) => {
    const res = await API.post("/auth/register", credentials);
    return res.data;
  },
  logout: async () => {
    const res = await API.post("/auth/logout");
    return res.data;
  }
};

export const apiManufacturers = {
  getAll: async (params) => {
    const res = await API.get("/manufacturers", { params });
    return res.data;
  },
  create: async (data) => {
    const res = await API.post("/manufacturers", data);
    return res.data;
  },
  update: async (id, data) => {
    const res = await API.put(`/manufacturers/${id}`, data);
    return res.data;
  },
  delete: async (id) => {
    const res = await API.delete(`/manufacturers/${id}`);
    return res.data;
  }
};

export const apiMedicines = {
  getAll: async (params) => {
    const res = await API.get("/medicines", { params });
    return res.data;
  },
  create: async (data) => {
    const res = await API.post("/medicines", data);
    return res.data;
  },
  update: async (id, data) => {
    const res = await API.put(`/medicines/${id}`, data);
    return res.data;
  },
  delete: async (id) => {
    const res = await API.delete(`/medicines/${id}`);
    return res.data;
  }
};

export const apiQR = {
  generate: async (data) => {
    const res = await API.post("/qr/generate", data);
    console.log(res.data);
    return res.data;
  },
  generateBulk: async (data) => {
    const res = await API.post("/qr/generate/bulk", data);
    console.log(res.data);
    return res.data;
  },
  getById: async (qrId) => {
    const res = await API.get(`/qr/${qrId}`);
    return res.data;
  },
  getList: async () => {
    const res = await API.get("/admin/qr/list");
    console.log(res.data);
    return res.data;
  }
};

export const apiVerification = {
  scan: async (data) => {
    const res = await API.post("/verify/scan", data);
    return res.data;
  },
  sendOtp: async (data) => {
    const res = await API.post("/verify/otp/send", data);
    return res.data;
  },
  confirmOtp: async (data) => {
    const res = await API.post("/verify/otp/confirm", data);
    return res.data;
  }
};

export const apiReports = {
  submit: async (data) => {
    const res = await API.post("/report/fake", data);
    return res.data;
  },
  getAll: async () => {
    const res = await API.get("/report/list");
    return res.data;
  }
};

export const apiAdmin = {
  getStats: async () => {
    const res = await API.get("/admin/stats");
    return res.data;
  }
};
