import type { ApiResponse } from "../types";

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...init?.headers,
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || payload.success === false) {
    throw new ApiError(payload.message ?? "Erro na requisição", response.status, payload.code, payload.details);
  }

  return payload.data;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: "PUT", body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  upload: <T>(path: string, formData: FormData) => request<T>(path, { method: "POST", body: formData }),
  fileUrl: (resumeId: string) => `${BASE_URL}/api/resumes/${resumeId}/file`,
};

export const endpoints = {
  health: () => api.get("/api/health"),
  overview: () => api.get("/api/dashboard/overview"),
  jobs: (query = "") => api.get(`/api/jobs${query}`),
  job: (id: string) => api.get(`/api/jobs/${id}`),
  createJob: (body: unknown) => api.post("/api/jobs", body),
  updateJob: (id: string, body: unknown) => api.put(`/api/jobs/${id}`, body),
  deleteJob: (id: string) => api.delete(`/api/jobs/${id}`),
  requirements: (jobId: string) => api.get(`/api/jobs/${jobId}/requirements`),
  createRequirement: (jobId: string, body: unknown) => api.post(`/api/jobs/${jobId}/requirements`, body),
  updateRequirement: (id: string, body: unknown) => api.put(`/api/requirements/${id}`, body),
  deleteRequirement: (id: string) => api.delete(`/api/requirements/${id}`),
  updateWeights: (jobId: string, items: Array<{ id: string; weight: number }>) =>
    api.put(`/api/jobs/${jobId}/requirements/weights`, { items }),
  parseRequirementsExcel: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.upload("/api/requirements/parse", form);
  },
  importRequirementsExcel: (jobId: string, file: File, mode: "append" | "replace") => {
    const form = new FormData();
    form.append("file", file);
    form.append("mode", mode);
    return api.upload(`/api/jobs/${jobId}/requirements/import`, form);
  },
  downloadRequirementsTemplate: async () => {
    const response = await fetch(`${BASE_URL}/api/requirements/template`);
    if (!response.ok) {
      throw new ApiError("Não foi possível baixar o modelo Excel", response.status);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "requisitos-exemplo.xlsx";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
  resumes: (jobId: string) => api.get(`/api/jobs/${jobId}/resumes`),
  uploadResumes: (jobId: string, files: File[]) => {
    const form = new FormData();
    files.forEach((file) => form.append("files", file));
    return api.upload(`/api/jobs/${jobId}/resumes`, form);
  },
  resumeText: (id: string) => api.get(`/api/resumes/${id}/text`),
  deleteResume: (id: string) => api.delete(`/api/resumes/${id}`),
  analyses: (jobId: string) => api.get(`/api/jobs/${jobId}/analyses`),
  createAnalyses: (jobId: string, resumeIds?: string[]) => api.post(`/api/jobs/${jobId}/analyses`, { resumeIds }),
  analysis: (id: string) => api.get(`/api/analyses/${id}`),
  startAnalysis: (id: string) => api.post(`/api/analyses/${id}/start`),
  submitAnalysisResult: (id: string, body: unknown) => api.post(`/api/analyses/${id}/result`, body),
  failAnalysis: (id: string, message: string) => api.post(`/api/analyses/${id}/fail`, { message }),
  cancelAnalysis: (id: string) => api.post(`/api/analyses/${id}/cancel`),
  reprocessAnalysis: (id: string) => api.post(`/api/analyses/${id}/reprocess`),
  updateEvaluation: (id: string, humanEvaluationStatus: string) =>
    api.put(`/api/analyses/${id}/evaluation`, { humanEvaluationStatus }),
  ranking: (jobId: string, query = "") => api.get(`/api/jobs/${jobId}/ranking${query}`),
  recalculate: (jobId: string) => api.post(`/api/jobs/${jobId}/analyses/recalculate`),
  dashboard: (jobId: string) => api.get(`/api/jobs/${jobId}/dashboard`),
  comparison: (jobId: string, analysisIds: string[]) =>
    api.get(`/api/jobs/${jobId}/comparison?analysisIds=${analysisIds.join(",")}`),
  candidate: (id: string) => api.get(`/api/candidates/${id}`),
  candidateNotes: (id: string) => api.get(`/api/candidates/${id}/notes`),
  addNote: (id: string, content: string, jobId?: string) => api.post(`/api/candidates/${id}/notes`, { content, jobId }),
};
