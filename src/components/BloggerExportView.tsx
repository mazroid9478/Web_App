import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { BloggerExportFormat, FormConfig } from '../types/builder';
import { generateBloggerHtml } from '../utils/codeGenerators';

interface BloggerExportViewProps {
  config: FormConfig;
}

export function BloggerExportView({ config }: BloggerExportViewProps) {
  const [format, setFormat] = useState<BloggerExportFormat>('blogger-page');
  const [copied, setCopied] = useState(false);

  const code = generateBloggerHtml(config, format);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      format === 'blogger-iframe'
        ? 'embed-blogger-iframe.html'
        : `${config.id || 'webapp-blogger'}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Kode Siap Upload ke Blogger
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Salin kode di bawah ini dan tempelkan ke menu Tampilan HTML pada Halaman atau Postingan Blogger Anda.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Unduh File .html</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Berhasil Disalin</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Salin Semua Kode</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setFormat('blogger-page')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                format === 'blogger-page'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Halaman Blogger (Rekomendasi)
            </button>
            <button
              type="button"
              onClick={() => setFormat('standalone-html')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                format === 'standalone-html'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              HTML Lengkap (Standalone)
            </button>
            <button
              type="button"
              onClick={() => setFormat('blogger-iframe')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                format === 'blogger-iframe'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Embed Iframe Apps Script
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-950 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5 text-xs text-slate-400">
              <span className="font-mono">
                {format === 'blogger-page'
                  ? 'blogger-halaman-html.txt'
                  : format === 'standalone-html'
                    ? 'index.html'
                    : 'blogger-iframe-embed.html'}
              </span>
              <span className="tabular-nums">{code.split('\n').length} baris</span>
            </div>
            <pre className="max-h-[560px] overflow-auto p-4 text-xs font-mono text-slate-100 leading-relaxed">
              <code>{code}</code>
            </pre>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Cara Pasang di Blogger
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Kode sudah terisolasi agar tidak bertabrakan dengan CSS bawaan tema blogspot Anda.
            </p>
          </div>

          <ol className="space-y-3.5 text-xs text-slate-700 leading-relaxed">
            <li className="flex gap-3">
              <span className="font-mono font-semibold text-slate-900 tabular-nums">01.</span>
              <span>
                Buka dashboard <strong className="text-slate-900">Blogger.com</strong> dan pilih blog tujuan Anda.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono font-semibold text-slate-900 tabular-nums">02.</span>
              <span>
                Masuk ke menu <strong className="text-slate-900">Halaman (Pages)</strong> lalu klik <strong className="text-slate-900">Halaman Baru</strong>.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono font-semibold text-slate-900 tabular-nums">03.</span>
              <span>
                Di pojok kiri atas editor, klik ikon pensil dan ubah mode dari Tampilan Menulis ke <strong className="text-slate-900">Tampilan HTML</strong>.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono font-semibold text-slate-900 tabular-nums">04.</span>
              <span>
                Tempel (paste) kode yang sudah disalin, beri judul halaman (misalnya: Request WebApp), lalu klik <strong className="text-slate-900">Publikasikan</strong>.
              </span>
            </li>
          </ol>

          <div className="border-t border-slate-200 pt-4 space-y-2 text-xs text-slate-600 leading-relaxed">
            <h3 className="font-semibold text-slate-900">Tips Tampilan Penuh di Blog</h3>
            <p>
              Jika kolom postingan tema Blogger Anda sempit karena ada sidebar, atur Lebar Kartu menjadi <strong className="text-slate-900">Penuh (100%)</strong> di tab Tampilan, atau gunakan mode Embed Iframe pada template halaman penuh.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
