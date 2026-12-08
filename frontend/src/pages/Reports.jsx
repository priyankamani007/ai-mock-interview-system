import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Sidebar from '../components/Sidebar';
import { reportAPI } from '../services/api';
import { HiOutlineDocumentReport, HiOutlineDownload, HiOutlineShare, HiOutlineEye } from 'react-icons/hi';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

function formatScores(apiReport) {
  return {
    id: apiReport.id,
    date: apiReport.created_at ? new Date(apiReport.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A',
    type: apiReport.type ? `${apiReport.type[0].toUpperCase()}${apiReport.type.slice(1)}` : 'Interview',
    domain: apiReport.domain ? `${apiReport.domain[0].toUpperCase()}${apiReport.domain.slice(1)}` : '',
    overall: apiReport.overall || 0,
    scores: {
      technical: apiReport.technical_score, communication: apiReport.communication_score,
      confidence: apiReport.confidence_score, fluency: apiReport.fluency_score,
      problemSolving: apiReport.problem_solving_score,
    },
    strengths: apiReport.strengths || [], weaknesses: apiReport.weaknesses || [],
    suggestions: apiReport.suggestions || [], emotionSummary: apiReport.emotion_summary || null,
  };
}

async function handleDownloadPDF(report) {
  const element = document.getElementById('report-content');
  if (!element) return;
  
  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      backgroundColor: '#0f172a', // dark-900 match
      useCORS: true
    });
    
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`InterviewAI_Report_${report.type}_${report.date.replace(/[\s,]+/g, '_')}.pdf`);
  } catch (error) {
    console.error('Error generating PDF:', error);
    alert('Failed to generate PDF. Please try again.');
  }
}

export default function Reports() {
  const [selected, setSelected] = useState(null);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await reportAPI.getAll();
        setReports(Array.isArray(res.data) ? res.data.map(formatScores) : []);
      } catch (e) {
        console.error('Could not load interview reports:', e);
        setLoadError(e.response?.data?.detail || 'Could not load your reports. Please sign in again and retry.');
      }
      finally { setLoading(false); }
    }
    load();
  }, []);

  const openReport = async (report) => {
    setSelected(report);
    setDetailLoading(true);
    setDetailError('');
    try {
      const response = await reportAPI.getById(report.id);
      const detail = response.data;
      setSelected(current => current?.id === report.id ? {
        ...current,
        type: detail.interview?.type ? `${detail.interview.type[0].toUpperCase()}${detail.interview.type.slice(1)}` : current.type,
        domain: detail.interview?.domain ? `${detail.interview.domain[0].toUpperCase()}${detail.interview.domain.slice(1)}` : current.domain,
        questions: detail.interview?.questions || [],
        answers: detail.interview?.answers || [],
        emotionSummary: detail.emotion_summary || current.emotionSummary,
      } : current);
    } catch (e) {
      setDetailError('Could not load the questions and answers for this report.');
    } finally {
      setDetailLoading(false);
    }
  };

  if (selected) {
    const r = selected;
    const radarData = Object.entries(r.scores).map(([key, val]) => ({
      subject: key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()), score: val,
    }));
    return (
      <div className="min-h-screen bg-dark-900 navbar-offset">
        <Sidebar />
        <main className="sidebar-content">
          <button onClick={() => { setSelected(null); setDetailError(''); }} className="text-sm text-indigo-400 hover:text-indigo-300 mb-6 flex items-center gap-1">← Back to Reports</button>
          {detailLoading && <p className="text-sm text-slate-400 mb-4">Loading this interview’s questions and answers…</p>}
          {detailError && <p role="alert" className="text-sm text-amber-300 mb-4">{detailError}</p>}
          <motion.div id="report-content" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 p-2 rounded-xl bg-dark-900">
            <div className="glass-card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div><h1 className="text-2xl font-bold text-white">{r.type} Interview Report</h1><p className="text-slate-500 text-sm">{r.domain} • {r.date}</p></div>
              <div className="flex items-center gap-3">
                <div className="text-center"><p className="text-4xl font-bold gradient-text">{r.overall}%</p><p className="text-xs text-slate-500">Overall Score</p></div>
                <button onClick={() => handleDownloadPDF(r)} className="btn-secondary !py-2 !px-4 text-sm flex items-center gap-1"><HiOutlineDownload /> PDF</button>
                <button className="btn-secondary !py-2 !px-4 text-sm flex items-center gap-1"><HiOutlineShare /> Share</button>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="glass-card p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Score Breakdown</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <RadarChart data={radarData}><PolarGrid stroke="rgba(255,255,255,0.1)" /><PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 11 }} /><Radar dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} strokeWidth={2} /></RadarChart>
                </ResponsiveContainer>
              </div>
              <div className="glass-card p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Category Scores</h3>
                <div className="space-y-3">
                  {Object.entries(r.scores).map(([key, val]) => (
                    <div key={key}><div className="flex justify-between text-sm mb-1"><span className="text-slate-400 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span><span className={`font-bold ${val >= 80 ? 'text-green-400' : val >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>{val}%</span></div>
                      <div className="h-2 bg-dark-600 rounded-full overflow-hidden"><motion.div initial={{ width: 0 }} animate={{ width: `${val}%` }} transition={{ duration: 1 }} className={`h-full rounded-full ${val >= 80 ? 'bg-green-500' : val >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`} /></div></div>
                  ))}
                </div>
              </div>
              <div className="glass-card p-6">
                <h3 className="text-lg font-semibold text-green-400 mb-4">✓ Strengths</h3>
                <ul className="space-y-2">{r.strengths.map((s, i) => (<li key={i} className="text-sm text-slate-300 flex items-start gap-2"><span className="text-green-400 mt-0.5">•</span> {s}</li>))}</ul>
              </div>
              <div className="glass-card p-6">
                <h3 className="text-lg font-semibold text-amber-400 mb-4">△ Areas to Improve</h3>
                <ul className="space-y-2">{r.weaknesses.map((w, i) => (<li key={i} className="text-sm text-slate-300 flex items-start gap-2"><span className="text-amber-400 mt-0.5">•</span> {w}</li>))}</ul>
              </div>
            </div>
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-indigo-400 mb-4">🤖 AI Suggestions</h3>
              <div className="grid sm:grid-cols-3 gap-3">
                {r.suggestions.map((s, i) => (<div key={i} className="p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/10"><p className="text-sm text-slate-300">{s}</p></div>))}
              </div>
            </div>
            {r.emotionSummary?.expressions && (
              <div className="glass-card p-6">
                <h3 className="text-lg font-semibold text-cyan-300 mb-2">Interview-wide Facial Expression Summary</h3>
                <p className="text-xs text-slate-500 mb-4">Average visible expression estimates from {r.emotionSummary.sample_count || 0} camera samples.</p>
                <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
                  {Object.entries(r.emotionSummary.expressions).map(([label, value]) => (
                    <div key={label}>
                      <div className="flex justify-between text-xs mb-1"><span className="text-slate-400 capitalize">{label}</span><span className="text-slate-500">{Math.round(value * 100)}%</span></div>
                      <div className="h-1.5 bg-dark-600 rounded-full overflow-hidden"><div className="h-full bg-cyan-500 rounded-full" style={{ width: `${value * 100}%` }} /></div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {r.questions?.length > 0 && (
              <div className="glass-card p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Questions and Your Answers</h3>
                <div className="space-y-4">
                  {r.questions.map((question, index) => (
                    <div key={index} className="rounded-xl bg-dark-700/50 p-4">
                      <p className="text-sm font-medium text-indigo-300">Q{index + 1}. {question}</p>
                      <p className="mt-2 text-sm text-slate-300">{r.answers?.[index] || 'No answer was saved for this question.'}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-900 navbar-offset">
      <Sidebar />
      <main className="sidebar-content">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Interview Reports</h1>
          <p className="text-slate-400 mb-8">View detailed performance reports from your interviews</p>
        </motion.div>
        {loading && <div className="flex items-center gap-3 mb-6"><div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /><span className="text-sm text-slate-500">Loading reports...</span></div>}
        {loadError && <p role="alert" className="mb-6 text-sm text-amber-300">{loadError}</p>}
        {!loading && !loadError && reports.length === 0 && <p className="glass-card p-6 text-sm text-slate-400">No interview reports have been saved yet.</p>}
        <div className="grid gap-4">
          {reports.map((r, i) => (
            <motion.div key={r.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }} onClick={() => openReport(r)}
              className="glass-card p-5 flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center"><HiOutlineDocumentReport className="text-white text-xl" /></div>
                <div><p className="font-semibold text-white group-hover:text-indigo-300 transition-colors">{r.type} Interview{r.domain ? ` — ${r.domain}` : ''}</p><p className="text-sm text-slate-500">{r.date}</p></div>
              </div>
              <div className="flex items-center gap-4">
                <p className={`text-2xl font-bold ${r.overall >= 80 ? 'text-green-400' : r.overall >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>{r.overall}%</p>
                <HiOutlineEye className="text-slate-500 group-hover:text-indigo-400 transition-colors text-lg" />
              </div>
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  );
}
