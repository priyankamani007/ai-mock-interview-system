import { useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import Sidebar from '../components/Sidebar';
import { resumeAPI } from '../services/api';
import { HiOutlineUpload, HiOutlineCheckCircle, HiOutlineCode,
         HiOutlineAcademicCap, HiOutlineBriefcase, HiOutlineRefresh, HiOutlineFolderOpen } from 'react-icons/hi';

function ResultSection({ title, icon: Icon, items = [], tone = 'indigo', emptyText }) {
  const toneClasses = {
    indigo: 'text-indigo-300 bg-indigo-400/10 border-indigo-400/15',
    cyan: 'text-cyan-300 bg-cyan-400/10 border-cyan-400/15',
    amber: 'text-amber-300 bg-amber-400/10 border-amber-400/15',
    purple: 'text-purple-300 bg-purple-400/10 border-purple-400/15',
  };
  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900/50 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="flex items-center gap-2 text-base font-semibold text-white"><Icon className={toneClasses[tone].split(' ')[0]} />{title}</h2>
        <span className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-slate-400">{items.length}</span>
      </div>
      {items.length ? (
        <ul className="space-y-2">
          {items.map((item, index) => {
            const text = typeof item === 'string' ? item : item.text || item.name || item.degree || item.role || '';
            return <li key={`${title}-${index}`} className={`rounded-xl border px-3.5 py-3 text-sm leading-relaxed ${toneClasses[tone]}`}>{text}</li>;
          })}
        </ul>
      ) : <p className="text-sm text-slate-500">{emptyText}</p>}
    </section>
  );
}

export default function ResumeUpload() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [parsed, setParsed] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    resumeAPI.getData()
      .then(res => { if (active && res.data) setParsed(res.data); })
      .catch(() => { /* No saved, current-format resume analysis */ });
    return () => { active = false; };
  }, []);

  const chooseFile = useCallback((selected) => {
    if (!selected) return;
    if (selected.type !== 'application/pdf' && !selected.name.toLowerCase().endsWith('.pdf')) {
      setError('Choose a PDF file.');
      return;
    }
    setFile(selected);
    setError('');
  }, []);

  const handleDrop = useCallback((event) => {
    event.preventDefault();
    setDragActive(false);
    chooseFile(event.dataTransfer?.files?.[0]);
  }, [chooseFile]);

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await resumeAPI.upload(formData);
      if (!response.data?.data) throw new Error('The parser returned no resume data.');
      setParsed({ ...response.data.data, filename: file.name });
    } catch (err) {
      console.error('Resume extraction failed:', err);
      setError(err.response?.data?.detail || err.message || 'Could not read this PDF. Try a text-based PDF.');
    } finally {
      setUploading(false);
    }
  };

  const reset = () => { setParsed(null); setFile(null); setError(''); };

  return (
    <div className="min-h-screen bg-dark-900 navbar-offset">
      <Sidebar />
      <main className="sidebar-content">
        <div className="mx-auto max-w-5xl">
          <motion.header initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300">Resume workspace</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-white">Resume analysis</h1>
            <p className="mt-2 max-w-2xl text-slate-400">Review skills and sections extracted from your PDF. Education, experience, and project lines are copied from the document; missing details are left blank.</p>
          </motion.header>

          {!parsed ? (
            <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl rounded-3xl border border-white/10 bg-gradient-to-br from-indigo-500/10 via-slate-900/80 to-purple-500/10 p-5 sm:p-8">
              <div
                onDragOver={event => { event.preventDefault(); setDragActive(true); }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => document.getElementById('resume-file-input')?.click()}
                onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') document.getElementById('resume-file-input')?.click(); }}
                role="button" tabIndex={0}
                className={`cursor-pointer rounded-2xl border border-dashed p-8 sm:p-12 text-center transition-all ${dragActive ? 'border-indigo-400 bg-indigo-400/10' : 'border-white/15 bg-black/10 hover:border-indigo-400/60 hover:bg-white/[0.03]'}`}>
                <input id="resume-file-input" type="file" accept="application/pdf,.pdf" onChange={event => chooseFile(event.target.files?.[0])} className="hidden" />
                <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-300/20"><HiOutlineUpload className="text-2xl" /></div>
                {file ? (
                  <><p className="font-semibold text-white">{file.name}</p><p className="mt-1 text-sm text-slate-400">{(file.size / 1024).toFixed(1)} KB · PDF</p></>
                ) : (
                  <><p className="font-semibold text-white">Drop your resume here</p><p className="mt-2 text-sm text-slate-400">or click to browse · PDF only</p></>
                )}
                <p className="mt-5 text-xs text-slate-500">Text-based PDFs work best. Scanned pages need OCR before upload.</p>
              </div>
              {error && <p role="alert" className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
              {file && <button onClick={handleUpload} disabled={uploading} className="btn-primary mt-5 w-full !py-3 disabled:cursor-wait disabled:opacity-60 sm:w-auto" id="upload-resume-btn">
                {uploading ? 'Extracting resume text…' : 'Analyze resume'}
              </button>}
            </motion.section>
          ) : (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <section className="flex flex-col gap-4 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <HiOutlineCheckCircle className="mt-0.5 shrink-0 text-xl text-emerald-300" />
                  <div><h2 className="font-semibold text-emerald-200">Text extraction complete</h2><p className="mt-1 text-sm text-slate-400">{parsed.filename || 'Uploaded resume'} · {parsed.skills?.length || 0} matched skills</p></div>
                </div>
                <button onClick={reset} className="btn-secondary flex items-center justify-center gap-2 !py-2.5 text-sm"><HiOutlineRefresh /> Analyze another PDF</button>
              </section>

              {(parsed.warnings || []).length > 0 && (
                <div className="space-y-2">{parsed.warnings.map((warning, index) => <p key={index} role="status" className="rounded-xl border border-amber-300/15 bg-amber-300/[0.06] px-4 py-3 text-sm text-amber-100/80">{warning}</p>)}</div>
              )}

              <section className="rounded-2xl border border-white/10 bg-slate-900/40 p-5 sm:p-6">
                <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-white"><HiOutlineCode className="text-indigo-300" />Matched skills</h2>
                {parsed.skills?.length ? <div className="flex flex-wrap gap-2">{parsed.skills.map(skill => <span key={skill} className="rounded-full border border-indigo-300/20 bg-indigo-400/10 px-3 py-1.5 text-sm text-indigo-100">{skill}</span>)}</div> : <p className="text-sm text-slate-500">No known skills were found in a skills section.</p>}
              </section>

              <div className="grid gap-5 lg:grid-cols-2">
                <ResultSection title="Education" icon={HiOutlineAcademicCap} tone="cyan" items={parsed.education} emptyText="No education section or clearly labeled degree was found." />
                <ResultSection title="Experience" icon={HiOutlineBriefcase} tone="amber" items={parsed.experience} emptyText="No experience section was found." />
                <ResultSection title="Projects" icon={HiOutlineFolderOpen} tone="purple" items={parsed.projects} emptyText="No projects section was found." />
              </div>

              {parsed.raw_text && <details className="group rounded-2xl border border-white/10 bg-slate-900/40 p-5">
                <summary className="cursor-pointer list-none font-medium text-slate-200 marker:hidden">Review extracted source text <span className="ml-1 text-xs text-slate-500">(verify details against this text)</span></summary>
                <pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-black/20 p-4 text-xs leading-relaxed text-slate-400">{parsed.raw_text}</pre>
              </details>}
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}
