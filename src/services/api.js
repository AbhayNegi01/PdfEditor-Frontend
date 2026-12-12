import axios from "axios";

const BASE_URL = (import.meta.env.VITE_BACKEND_URL || "http://localhost:8000").replace(/\/+$/, "");

let accessTokenMemory = localStorage.getItem("pdfease_token") || null;

export function setAuthToken(token) {
  accessTokenMemory = token || null;
  if (token) {
    localStorage.setItem("pdfease_token", token);
  } else {
    localStorage.removeItem("pdfease_token");
  }
}

export function getAuthToken() {
  return accessTokenMemory;
}

export const apiClient = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  if (accessTokenMemory && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${accessTokenMemory}`;
  }
  return config;
});

let refreshPromise = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    if (
      status === 401 &&
      original &&
      !original._retry &&
      !original.url?.includes("/auth/login") &&
      !original.url?.includes("/auth/register") &&
      !original.url?.includes("/auth/refresh")
    ) {
      original._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${BASE_URL}/api/v1/auth/refresh`, {}, { withCredentials: true })
            .finally(() => {
              refreshPromise = null;
            });
        }
        const res = await refreshPromise;
        const newToken = res.data?.data?.accessToken;
        if (newToken) {
          setAuthToken(newToken);
          original.headers.Authorization = `Bearer ${newToken}`;
        }
        return apiClient(original);
      } catch {
        setAuthToken(null);
        if (!original.url?.includes("/auth/me") && typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("pdfease:unauthorized"));
        }
      }
    }

    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = "Something went wrong") {
  let data = error?.response?.data;
  if (data instanceof ArrayBuffer) {
    try {
      data = JSON.parse(new TextDecoder().decode(data));
    } catch {
      data = null;
    }
  }
  if (data?.errors?.length > 0) {
    return data.errors.map((e) => e.message).join(", ");
  }
  return data?.message || error?.message || fallback;
}

export const authApi = {
  register: (payload) => apiClient.post("/auth/register", payload),
  login: (payload) => apiClient.post("/auth/login", payload),
  logout: () => apiClient.post("/auth/logout"),
  me: () => apiClient.get("/auth/me"),
  // forgotPassword: (email) => apiClient.post("/auth/forgot-password", { email }),
  // verifyOtp: (payload) => apiClient.post("/auth/verify-otp", payload),
  // resetPassword: (payload) => apiClient.post("/auth/reset-password", payload),
};

export const pdfApi = {
  list: (params) => apiClient.get("/pdfs", { params }),
  getById: (pdfId) => apiClient.get(`/pdfs/${pdfId}`),
  getFileBuffer: (pdfId) =>
    apiClient.get(`/pdfs/${pdfId}/file`, {
      params: { t: Date.now() },
      responseType: "arraybuffer",
    }),
  upload: (formData, onUploadProgress) =>
    apiClient.post("/pdfs", formData, { onUploadProgress }),
  update: (pdfId, payload) => apiClient.put(`/pdfs/${pdfId}`, payload),
  patch: (pdfId, payload) => apiClient.patch(`/pdfs/${pdfId}`, payload),
  duplicate: (pdfId) => apiClient.post(`/pdfs/${pdfId}/duplicate`),
  remove: (pdfId) => apiClient.delete(`/pdfs/${pdfId}`),
  applyPageOperations: (pdfId, pagePlan) =>
    apiClient.post(`/pdfs/${pdfId}/pages`, { pagePlan }),
  extractPages: (pdfId, payload) =>
    apiClient.post(`/pdfs/${pdfId}/pages/extract`, payload, {
      responseType: payload.saveToWorkspace ? "json" : "blob",
    }),
  exportPdf: (pdfId, payload) =>
    apiClient.post(`/pdfs/${pdfId}/export`, payload, { responseType: "blob" }),
  downloadOriginal: (pdfId, flattened = false) =>
    apiClient.get(`/pdfs/${pdfId}/download`, {
      params: flattened ? { flattened: "true" } : undefined,
      responseType: "blob",
    }),
};

export const signatureApi = {
  list: () => apiClient.get("/signatures"),
  create: (payload) => apiClient.post("/signatures", payload),
  remove: (signatureId) => apiClient.delete(`/signatures/${signatureId}`),
};

export const toolsApi = {
  merge: (formData, saveToWorkspace = false) =>
    apiClient.post("/tools/merge", formData, {
      responseType: saveToWorkspace ? "json" : "blob",
    }),
  split: (formData, saveToWorkspace = false) =>
    apiClient.post("/tools/split", formData, {
      responseType: saveToWorkspace ? "json" : "blob",
    }),
  compress: (formData, saveToWorkspace = false) =>
    apiClient.post("/tools/compress", formData, {
      responseType: saveToWorkspace ? "json" : "blob",
    }),
  imagesToPdf: (formData, saveToWorkspace = false) =>
    apiClient.post("/tools/images-to-pdf", formData, {
      responseType: saveToWorkspace ? "json" : "blob",
    }),
};
