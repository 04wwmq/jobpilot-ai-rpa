import type { ApplicationStatus, Job, MatchAnalysis } from "./types";

const API_BASE = "/api";

export async function fetchJobs(filters: {
  keyword?: string;
  location?: string;
  status?: string;
  minScore?: string;
}): Promise<Job[]> {
  const params = new URLSearchParams();
  if (filters.keyword) params.set("keyword", filters.keyword);
  if (filters.location) params.set("location", filters.location);
  if (filters.status) params.set("status", filters.status);
  if (filters.minScore) params.set("min_score", filters.minScore);

  const response = await fetch(`${API_BASE}/jobs?${params.toString()}`);
  if (!response.ok) throw new Error("岗位列表加载失败");
  return response.json();
}

export async function analyzeJob(jobId: number): Promise<MatchAnalysis> {
  const response = await fetch(`${API_BASE}/jobs/${jobId}/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({})
  });
  if (!response.ok) throw new Error("匹配分析失败");
  return response.json();
}

export async function updateJobStatus(jobId: number, status: ApplicationStatus): Promise<Job> {
  const response = await fetch(`${API_BASE}/jobs/${jobId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status })
  });
  if (!response.ok) throw new Error("投递状态更新失败");
  return response.json();
}

