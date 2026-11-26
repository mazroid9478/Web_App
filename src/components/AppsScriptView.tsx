import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { FormConfig } from '../types/builder';
import {
  generateAppsScriptCodeGs,
  generateAppsScriptIndexHtml,
} from '../utils/codeGenerators';

interface AppsScriptViewProps {
  config: FormConfig;
  onUpdateAppsScriptUrl: (url: string) => void;
}

export function AppsScriptView({
  config,
  onUpdateAppsScriptUrl,
}: AppsScriptViewProps) {
  const [activeFile, setActiveFile] = useState<'code-gs' | 'index-html'>('code-gs');
  const [copied, setCopied] = useState(false);

  const codeGs = generateAppsScriptCodeGs(config);
  const indexHtml = generateAppsScriptIndexHtml(config);
  const currentContent = activeFile === 'code-gs' ? codeGs : indexHtml;

  const handleCopy = () => {
    navigator.clipboard.writeText(currentContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const filename = activeFile === 'code-gs' ? 'Code.gs' : 'Index.html';
    const blob = new Blob([currentContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Integrasi Google Apps Script & Google Sheets
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Gunakan skrip berikut jika Anda ingin menyimpan setiap data request secara otomatis ke Google Sheets dan meng-embed URL `/exec` ke Blogger.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Unduh {activeFile === 'code-gs' ? 'Code.gs' : 'Index.html'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Salin {activeFile === 'code-gs' ? 'Code.gs' : 'Index.html'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveFile('code-gs')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeFile === 'code-gs'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1. Code.gs (Backend Sheets)
            </button>
            <button
              type="button"
              onClick={() => setActiveFile('index-html')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeFile === 'index-html'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2. Index.html (Tampilan WebApp)
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-950 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5 text-xs text-slate-400">
              <span className="font-mono">
                {activeFile === 'code-gs' ? 'Code.gs' : 'Index.html'}
              </span>
              <span className="tabular-nums">
                {currentContent.split('\n').length} baris
              </span>
            </div>
            <pre className="max-h-[540px] overflow-auto p-4 text-xs font-mono text-slate-100 leading-relaxed">
              <code>{currentContent}</code>
            </pre>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Hubungkan URL Web App Anda
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Setelah men-deploy Apps Script sebagai Web App, tempelkan URL `/exec` di sini agar kode Blogger Anda otomatis mengirim data ke Google Sheets.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                URL Deployment (`/exec`)
              </label>
              <input
                type="url"
                value={config.appsScriptUrl}
                onChange={(e) => onUpdateAppsScriptUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Langkah Deploy di Google Apps Script
            </h2>
            <ol className="space-y-3 text-xs text-slate-700 leading-relaxed">
              <li className="flex gap-3">
                <span className="font-mono font-semibold text-slate-900 tabular-nums">01.</span>
                <span>
                  Buka Google Sheets baru lalu pilih menu <strong className="text-slate-900">Ekstensi &rarr; Apps Script</strong>.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono font-semibold text-slate-900 tabular-nums">02.</span>
                <span>
                  Tempelkan isi <strong className="text-slate-900">Code.gs</strong>, lalu buat file HTML baru bernama <strong className="text-slate-900">Index</strong> dan tempelkan isi <strong className="text-slate-900">Index.html</strong>.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono font-semibold text-slate-900 tabular-nums">03.</span>
                <span>
                  Klik <strong className="text-slate-900">Deploy &rarr; New deployment</strong>, pilih tipe <strong className="text-slate-900">Web app</strong>, akses set ke <strong className="text-slate-900">Anyone</strong>.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono font-semibold text-slate-900 tabular-nums">04.</span>
                <span>
                  Salin URL `/exec` untuk ditempel di atas atau langsung disematkan di Blogger via mode Embed Iframe.
                </span>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
