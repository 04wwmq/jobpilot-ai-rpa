export type ApplicationStatus =
  | "not_applied"
  | "planned"
  | "applied"
  | "interview"
  | "rejected"
  | "offer";

export interface Job {
  id: number;
  title: string;
  company: string;
  location: string;
  salary: string;
  requirements: string[];
  description: string;
  link: string;
  status: ApplicationStatus;
  match_score: number | null;
  recommendation: string | null;
  risks: string[];
}

export interface MatchBreakdown {
  tech_score: number;
  graduate_score: number;
  salary_score: number;
  location_score: number;
  risk_penalty: number;
}

export interface AIAnalysis {
  summary: string;
  match: string;
  suggestion: string;
  risk: string;
}

export interface MatchAnalysis {
  job_id: number;
  score: number;
  breakdown: MatchBreakdown;
  recommendation: string;
  risks: string[];
  ai_analysis: AIAnalysis;
  ai_ready_prompt: string;
}
