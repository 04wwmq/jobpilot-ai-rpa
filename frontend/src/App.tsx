import { AlertTriangle, BriefcaseBusiness, CheckCircle2, Filter, RefreshCw, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { DEMO_FALLBACK_MESSAGE, analyzeJob, fetchJobs, isDemoMode, updateJobStatus } from "./api";
import type { ApplicationStatus, Job, MatchAnalysis } from "./types";

const statusLabels: Record<ApplicationStatus, string> = {
  not_applied: "未投递",
  planned: "计划投递",
  applied: "已投递",
  interview: "面试中",
  rejected: "已拒绝",
  offer: "Offer"
};

const statusOptions = Object.entries(statusLabels) as [ApplicationStatus, string][];

function App() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [analysis, setAnalysis] = useState<MatchAnalysis | null>(null);
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [status, setStatus] = useState("");
  const [minScore, setMinScore] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [demoNotice, setDemoNotice] = useState("");

  const selectedId = selectedJob?.id;

  useEffect(() => {
    void loadJobs();
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    void analyzeJob(selectedId).then(setAnalysis).catch(() => setAnalysis(null));
  }, [selectedId]);

  async function loadJobs() {
    setLoading(true);
    setError("");
    try {
      const data = await fetchJobs({ keyword, location, status, minScore });
      setDemoNotice(isDemoMode() ? DEMO_FALLBACK_MESSAGE : "");
      setJobs(data);
      setSelectedJob((current) => {
        if (current && data.some((job) => job.id === current.id)) {
          return data.find((job) => job.id === current.id) ?? current;
        }
        return data[0] ?? null;
      });
    } catch (err) {
      setDemoNotice(DEMO_FALLBACK_MESSAGE);
      setError(err instanceof Error ? err.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(job: Job, nextStatus: ApplicationStatus) {
    const updated = await updateJobStatus(job.id, nextStatus);
    setJobs((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    setSelectedJob((current) => (current?.id === updated.id ? updated : current));
  }

  const stats = useMemo(() => {
    const average = jobs.length
      ? Math.round(jobs.reduce((sum, job) => sum + (job.match_score ?? 0), 0) / jobs.length)
      : 0;
    return {
      total: jobs.length,
      average,
      applied: jobs.filter((job) => ["applied", "interview", "offer"].includes(job.status)).length
    };
  }, [jobs]);

  return (
    <main className="app-shell">
      <section className="topbar">
        <div>
          <p className="eyebrow">AI Agent + RPA MVP</p>
          <h1>JobPilot</h1>
        </div>
        <button className="icon-button" onClick={loadJobs} aria-label="刷新岗位" title="刷新岗位">
          <RefreshCw size={18} />
        </button>
      </section>

      <section className="stats-band">
        <div>
          <span>岗位总数</span>
          <strong>{stats.total}</strong>
        </div>
        <div>
          <span>平均匹配度</span>
          <strong>{stats.average}</strong>
        </div>
        <div>
          <span>已推进</span>
          <strong>{stats.applied}</strong>
        </div>
      </section>

      <section className="filters">
        <label>
          <Search size={16} />
          <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="关键词 / 公司 / 技术栈" />
        </label>
        <label>
          <Filter size={16} />
          <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="地点" />
        </label>
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">全部状态</option>
          {statusOptions.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select value={minScore} onChange={(event) => setMinScore(event.target.value)}>
          <option value="">全部匹配度</option>
          <option value="80">80 分以上</option>
          <option value="65">65 分以上</option>
          <option value="50">50 分以上</option>
        </select>
        <button className="primary-button" onClick={loadJobs}>
          筛选
        </button>
      </section>

      {demoNotice && <div className="notice">{demoNotice}</div>}
      {error && <div className="error">{error}</div>}

      <section className="workspace">
        <div className="job-list">
          {loading ? (
            <div className="empty">加载岗位中...</div>
          ) : jobs.length === 0 ? (
            <div className="empty">没有符合条件的岗位</div>
          ) : (
            jobs.map((job) => (
              <button
                className={`job-row ${selectedJob?.id === job.id ? "active" : ""}`}
                key={job.id}
                onClick={() => setSelectedJob(job)}
              >
                <span className="score">{job.match_score ?? "-"}</span>
                <span>
                  <strong>{job.title}</strong>
                  <small>
                    {job.company} · {job.location} · {job.salary}
                  </small>
                </span>
                <em>{statusLabels[job.status]}</em>
              </button>
            ))
          )}
        </div>

        <JobDetail job={selectedJob} analysis={analysis} onStatusChange={handleStatusChange} />
      </section>
    </main>
  );
}

function JobDetail({
  job,
  analysis,
  onStatusChange
}: {
  job: Job | null;
  analysis: MatchAnalysis | null;
  onStatusChange: (job: Job, status: ApplicationStatus) => void;
}) {
  if (!job) {
    return (
      <aside className="detail-panel">
        <div className="empty">选择一个岗位查看详情</div>
      </aside>
    );
  }

  const score = analysis?.score ?? job.match_score ?? 0;
  const risks = analysis?.risks ?? job.risks;

  return (
    <aside className="detail-panel">
      <div className="detail-header">
        <div>
          <h2>{job.title}</h2>
          <p>
            {job.company} · {job.location} · {job.salary}
          </p>
        </div>
        <div className={`score-ring ${score >= 80 ? "great" : score >= 65 ? "good" : "watch"}`}>{score}</div>
      </div>

      <div className="section-title">
        <BriefcaseBusiness size={18} />
        技术要求
      </div>
      <div className="tags">
        {job.requirements.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </div>

      <div className="section-title">
        <CheckCircle2 size={18} />
        推荐理由
      </div>
      <p className="body-text">{analysis?.recommendation ?? job.recommendation}</p>

      {analysis?.ai_analysis && (
        <div className="ai-box">
          <strong>{analysis.ai_analysis.summary}</strong>
          <span>{analysis.ai_analysis.match}</span>
          <span>{analysis.ai_analysis.suggestion}</span>
          <span>{analysis.ai_analysis.risk}</span>
        </div>
      )}

      {analysis && (
        <div className="breakdown">
          <span>技术 {analysis.breakdown.tech_score}/40</span>
          <span>应届 {analysis.breakdown.graduate_score}/20</span>
          <span>薪资 {analysis.breakdown.salary_score}/15</span>
          <span>地点 {analysis.breakdown.location_score}/15</span>
          <span>风险 -{analysis.breakdown.risk_penalty}</span>
        </div>
      )}

      <div className="section-title">
        <AlertTriangle size={18} />
        风险提示
      </div>
      {risks.length ? (
        <ul className="risk-list">
          {risks.map((risk) => (
            <li key={risk}>{risk}</li>
          ))}
        </ul>
      ) : (
        <p className="body-text">暂无明显风险关键词。</p>
      )}

      <div className="section-title">岗位描述</div>
      <p className="body-text">{job.description}</p>

      <div className="actions">
        <select value={job.status} onChange={(event) => onStatusChange(job, event.target.value as ApplicationStatus)}>
          {statusOptions.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <a className="primary-button link-button" href={job.link} target="_blank" rel="noreferrer">
          查看来源
        </a>
      </div>
    </aside>
  );
}

export default App;
