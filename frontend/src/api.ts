import type { ApplicationStatus, Job, MatchAnalysis } from "./types";

const API_BASE = "/api";
export const DEMO_FALLBACK_MESSAGE = "当前为演示模式，已加载本地模拟岗位数据";

type DemoJob = Job & {
  skills: string[];
  score: number;
  reason: string;
  risk: string;
  ai_analysis: MatchAnalysis["ai_analysis"];
  breakdown: MatchAnalysis["breakdown"];
};

let demoMode = false;

const mockJobs: DemoJob[] = [
  {
    id: 1,
    title: "Python 后端开发工程师（校招）",
    company: "云舟科技",
    location: "上海",
    salary: "12-18K",
    requirements: ["Python", "FastAPI", "SQL", "RESTful API", "应届生"],
    skills: ["Python", "FastAPI", "SQL", "RESTful API", "应届生"],
    description: "参与企业自动化平台后端开发，有导师带教，欢迎计算机相关专业应届生投递。",
    link: "https://mock.jobs/job/python-backend-campus",
    status: "planned",
    match_score: 88,
    score: 88,
    recommendation: "技术栈与 Python/FastAPI/SQL 高度重合，且校招岗位对应届生友好，建议优先投递。",
    reason: "技术匹配度高，岗位方向清晰，适合展示后端 API 和自动化项目经验。",
    risks: [],
    risk: "暂无明显风险关键词。",
    ai_analysis: {
      summary: "该岗位偏 Python 后端开发，重点关注接口设计、数据库和工程协作。",
      match: "候选人的 Python、FastAPI、SQL 和 RPA 项目经历与岗位要求高度匹配。",
      suggestion: "简历中突出 FastAPI 接口、SQLite 数据建模、自动化采集和部署经验。",
      risk: "薪资和城市匹配度较好，需确认试用期培养机制和导师投入。"
    },
    breakdown: { tech_score: 36, graduate_score: 20, salary_score: 15, location_score: 15, risk_penalty: 0 }
  },
  {
    id: 2,
    title: "React 全栈开发实习转正",
    company: "星桥数据",
    location: "杭州",
    salary: "10-15K",
    requirements: ["React", "TypeScript", "Python", "SQLite", "实习转正"],
    skills: ["React", "TypeScript", "Python", "SQLite", "实习转正"],
    description: "负责内部数据看板和接口联调，团队提供代码评审和新人培养机制。",
    link: "https://mock.jobs/job/react-fullstack-intern",
    status: "not_applied",
    match_score: 84,
    score: 84,
    recommendation: "前后端技能都有覆盖，适合用 JobPilot 项目展示全栈闭环能力。",
    reason: "React、TypeScript、Python 与项目经历重合，实习转正对应届生友好。",
    risks: [],
    risk: "暂无明显风险关键词。",
    ai_analysis: {
      summary: "该岗位偏 React + Python 全栈开发，重视业务工具和数据看板交付。",
      match: "前端技术栈匹配度高，后端 Python 能力可支撑接口联调。",
      suggestion: "补充一个前端筛选、状态管理和 API 联调的项目亮点。",
      risk: "需要确认实习转正标准、转正周期和实际后端参与深度。"
    },
    breakdown: { tech_score: 33, graduate_score: 20, salary_score: 15, location_score: 15, risk_penalty: 0 }
  },
  {
    id: 3,
    title: "RPA 自动化开发助理",
    company: "流程引擎实验室",
    location: "远程",
    salary: "8-12K",
    requirements: ["Python", "Playwright", "爬虫基础", "0-1年"],
    skills: ["Python", "Playwright", "爬虫基础", "0-1年"],
    description: "使用 Playwright 和脚本工具完成网页自动化采集、数据清洗和流程编排。",
    link: "https://mock.jobs/job/rpa-assistant",
    status: "applied",
    match_score: 78,
    score: 78,
    recommendation: "与 JobPilot 的 RPA 采集能力强相关，适合作为项目展示型投递目标。",
    reason: "Python 和 Playwright 命中核心要求，岗位年限要求低。",
    risks: ["薪资区间略低于理想区间。"],
    risk: "薪资区间略低于理想区间。",
    ai_analysis: {
      summary: "该岗位偏 RPA 自动化和网页采集，强调脚本能力与流程稳定性。",
      match: "Playwright 采集、本地数据入库和任务脚本经验都能直接转化为面试素材。",
      suggestion: "准备一个说明采集容错、去重入库、日志记录的项目讲解版本。",
      risk: "薪资上限偏保守，需确认岗位是否偏执行脚本维护。"
    },
    breakdown: { tech_score: 28, graduate_score: 20, salary_score: 10, location_score: 15, risk_penalty: 0 }
  },
  {
    id: 4,
    title: "初级 AI 应用开发工程师",
    company: "智简未来",
    location: "上海",
    salary: "15-25K",
    requirements: ["Python", "FastAPI", "LLM API", "Prompt Engineering", "应届"],
    skills: ["Python", "FastAPI", "LLM API", "Prompt Engineering", "应届"],
    description: "参与 AI Agent 应用、知识库问答和自动化工作流开发，重视工程落地能力。",
    link: "https://mock.jobs/job/junior-ai-app",
    status: "planned",
    match_score: 86,
    score: 86,
    recommendation: "AI Agent + FastAPI 方向与 JobPilot 升级方向高度贴合，建议重点准备。",
    reason: "Python、FastAPI、AI API 调用和 Agent 项目经验均可直接展示。",
    risks: [],
    risk: "暂无明显风险关键词。",
    ai_analysis: {
      summary: "该岗位偏 AI 应用开发，关注大模型 API 接入、Agent 流程和后端工程化。",
      match: "JobPilot 的 AI 分析模块、规则回退和接口设计都能体现岗位所需能力。",
      suggestion: "补充 OpenAI API 结构化输出、失败回退和 prompt 设计说明。",
      risk: "需确认团队是否有成熟产品场景，避免岗位过度偏 Demo 或售前支持。"
    },
    breakdown: { tech_score: 34, graduate_score: 20, salary_score: 12, location_score: 15, risk_penalty: 0 }
  },
  {
    id: 5,
    title: "前端工程师（业务增长）",
    company: "鲸跃互娱",
    location: "北京",
    salary: "13-20K",
    requirements: ["React", "TypeScript", "数据埋点", "A/B Test"],
    skills: ["React", "TypeScript", "数据埋点", "A/B Test"],
    description: "负责增长活动页、运营工具和数据实验平台，节奏较快，强调业务理解。",
    link: "https://mock.jobs/job/frontend-growth",
    status: "not_applied",
    match_score: 63,
    score: 63,
    recommendation: "React 与 TypeScript 匹配，但增长和埋点经验需要补强，可作为备选。",
    reason: "技术栈部分命中，业务增长场景经验较弱。",
    risks: ["岗位节奏较快，可能对业务响应速度要求较高。"],
    risk: "岗位节奏较快，可能对业务响应速度要求较高。",
    ai_analysis: {
      summary: "该岗位偏前端业务增长，重点在活动页、埋点和实验平台。",
      match: "前端基础匹配，但数据分析、增长实验和业务指标经验需要补充。",
      suggestion: "在简历中加入筛选面板、指标看板、状态流转等管理端能力。",
      risk: "业务节奏可能较快，需确认是否存在高频临时需求。"
    },
    breakdown: { tech_score: 18, graduate_score: 12, salary_score: 15, location_score: 5, risk_penalty: 0 }
  },
  {
    id: 6,
    title: "Java 后端开发工程师",
    company: "海川金融外包",
    location: "深圳",
    salary: "14-22K",
    requirements: ["Java", "Spring Boot", "MySQL", "3年以上"],
    skills: ["Java", "Spring Boot", "MySQL", "3年以上"],
    description: "金融系统驻场外包项目，要求抗压能力强，可能存在阶段性加班。",
    link: "https://mock.jobs/job/java-finance-outsourcing",
    status: "not_applied",
    match_score: 38,
    score: 38,
    recommendation: "技术栈和经验要求与当前画像差距较大，不建议优先投递。",
    reason: "Java/Spring 与当前 Python/React/RPA 项目展示方向不一致，且要求 3 年以上经验。",
    risks: ["外包岗位需确认成长空间。", "强调抗压，可能存在高压交付环境。"],
    risk: "外包岗位需确认成长空间；强调抗压，可能存在高压交付环境。",
    ai_analysis: {
      summary: "该岗位偏 Java 金融后端，且更接近有经验候选人岗位。",
      match: "当前 Python、FastAPI 和前端能力与岗位核心技术栈重合较低。",
      suggestion: "若想投递同类岗位，需要补充 Java、Spring Boot、MySQL 事务和金融业务项目。",
      risk: "存在外包和高压交付信号，且经验门槛不适合应届生优先选择。"
    },
    breakdown: { tech_score: 7, graduate_score: 4, salary_score: 12, location_score: 5, risk_penalty: 16 }
  }
];

export function isDemoMode(): boolean {
  return demoMode;
}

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

  try {
    const response = await fetch(`${API_BASE}/jobs?${params.toString()}`);
    if (!response.ok) throw new Error("Backend unavailable");
    demoMode = false;
    return response.json();
  } catch {
    demoMode = true;
    return filterMockJobs(filters);
  }
}

export async function analyzeJob(jobId: number): Promise<MatchAnalysis> {
  try {
    const response = await fetch(`${API_BASE}/jobs/${jobId}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({})
    });
    if (!response.ok) throw new Error("Backend unavailable");
    return response.json();
  } catch {
    demoMode = true;
    return buildMockAnalysis(jobId);
  }
}

export async function updateJobStatus(jobId: number, status: ApplicationStatus): Promise<Job> {
  try {
    const response = await fetch(`${API_BASE}/jobs/${jobId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });
    if (!response.ok) throw new Error("Backend unavailable");
    return response.json();
  } catch {
    demoMode = true;
    const job = mockJobs.find((item) => item.id === jobId);
    if (!job) throw new Error("演示岗位不存在");
    job.status = status;
    return job;
  }
}

function filterMockJobs(filters: {
  keyword?: string;
  location?: string;
  status?: string;
  minScore?: string;
}): Job[] {
  const keyword = filters.keyword?.trim().toLowerCase();
  const location = filters.location?.trim();
  const minScore = filters.minScore ? Number(filters.minScore) : 0;

  return mockJobs.filter((job) => {
    const keywordText = [job.title, job.company, job.description, job.requirements.join(" "), job.skills.join(" ")]
      .join(" ")
      .toLowerCase();
    const matchKeyword = !keyword || keywordText.includes(keyword);
    const matchLocation = !location || job.location.includes(location);
    const matchStatus = !filters.status || job.status === filters.status;
    const matchScore = job.score >= minScore;
    return matchKeyword && matchLocation && matchStatus && matchScore;
  });
}

function buildMockAnalysis(jobId: number): MatchAnalysis {
  const job = mockJobs.find((item) => item.id === jobId) ?? mockJobs[0];
  return {
    job_id: job.id,
    score: job.score,
    breakdown: job.breakdown,
    recommendation: job.reason,
    risks: job.risks,
    ai_analysis: job.ai_analysis,
    ai_ready_prompt: `Demo fallback prompt for ${job.title}`
  };
}
