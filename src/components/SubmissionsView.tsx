import { useState } from 'react';
import { Check, Download, ExternalLink, Search, Trash2, X } from 'lucide-react';
import { FormConfig, SubmissionRecord } from '../types/builder';
import { formatWhatsAppBrief } from '../utils/codeGenerators';

interface SubmissionsViewProps {
  config: FormConfig;
  submissions: SubmissionRecord[];
  onDeleteSubmission: (id: string) => void;
  onGoToBuilder: () => void;
  isCloudSynced?: boolean;
}

export function SubmissionsView({
  config,
  submissions,
  onDeleteSubmission,
  onGoToBuilder,
  isCloudSynced = false,
}: SubmissionsViewProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<SubmissionRecord | null>(null);
  const [exportedCsv, setExportedCsv] = useState(false);

  const filtered = submissions.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.applicantName.toLowerCase().includes(q) ||
      item.organization.toLowerCase().includes(q) ||
      item.appName.toLowerCase().includes(q) ||
      item.whatsapp.toLowerCase().includes(q) ||
      item.formTitle.toLowerCase().includes(q)
    );
  });

  const handleExportCsv = () => {
    const targetRows = filtered.length > 0 ? filtered : submissions;
    if (targetRows.length === 0) return;

    const allFields = config.sections
      .filter((s) => s.enabled)
      .flatMap((s) => s.fields);

    const extraKeysSet = new Set<string>();
    targetRows.forEach((s) => {
      Object.keys(s.values || {}).forEach((k) => {
        if (!allFields.some((f) => f.id === k)) {
          extraKeysSet.add(k);
        }
      });
    });
    const extraKeys = Array.from(extraKeysSet);

    const headers = [
      'ID Request',
      'Waktu Submit',
      'Judul Formulir',
      'Pemohon',
      'Usaha / Instansi',
      'No WhatsApp',
      'Nama Aplikasi',
      ...allFields.map((f) => f.label),
      ...extraKeys,
    ];

    const escapeCsvCell = (val: unknown): string => {
      const str = Array.isArray(val)
        ? val.join('; ')
        : val === null || val === undefined
          ? ''
          : String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const rows = targetRows.map((s) => [
      s.id,
      new Date(s.submittedAt).toLocaleString('id-ID'),
      s.formTitle,
      s.applicantName,
      s.organization,
      s.whatsapp,
      s.appName,
      ...allFields.map((f) => s.values?.[f.id] ?? ''),
      ...extraKeys.map((k) => s.values?.[k] ?? ''),
    ]);

    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map(escapeCsvCell).join(','))
        .join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.download = `form-submissions-${dateStamp}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    setExportedCsv(true);
    setTimeout(() => setExportedCsv(false), 2000);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Data Request Masuk
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Riwayat pengiriman formulir WebApp Anda.{' '}
            {isCloudSynced
              ? 'Data tersinkron dengan Cloud Firestore.'
              : 'Masuk dengan Google di tab Firebase untuk menyinkronkan ke Firestore.'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama atau aplikasi..."
              className="rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none w-56"
            />
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            {exportedCsv ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>CSV Diunduh</span>
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                <span>
                  Export CSV{query.trim() && filtered.length > 0 ? ` (${filtered.length})` : ''}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {submissions.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-12 text-center">
          <h2 className="text-base font-semibold text-slate-900">
            Belum ada request tersimpan
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
            Isi dan kirim formulir pada tab Builder Form untuk melihat bagaimana data brief aplikasi tercatat secara terstruktur.
          </p>
          <button
            type="button"
            onClick={onGoToBuilder}
            className="mt-5 inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Buka Formulir Preview
          </button>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4">Pemohon</th>
                <th className="py-3 px-4">Usaha / Instansi</th>
                <th className="py-3 px-4">Nama Aplikasi</th>
                <th className="py-3 px-4">No WhatsApp</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                    {new Date(item.submittedAt).toLocaleDateString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900">
                    {item.applicantName || '-'}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {item.organization || '-'}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-800">
                    {item.appName || '-'}
                  </td>
                  <td className="py-3 px-4 text-xs font-mono text-slate-600 tabular-nums">
                    {item.whatsapp || '-'}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                    >
                      Lihat Brief
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSubmission(item.id)}
                      title="Hapus data"
                      className="inline-flex p-1 text-slate-400 hover:text-red-600 align-middle cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                    Tidak ada data yang cocok dengan kata kunci pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {selected.appName || selected.formTitle}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selected.applicantName} · {selected.organization || 'Personal'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <pre className="mt-4 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed">
              {formatWhatsAppBrief(config, selected.values)}
            </pre>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              {selected.whatsapp && (
                <a
                  href={`https://wa.me/${selected.whatsapp.replace(/[^0-9]/g, '').replace(/^0/, '62')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <span>Hubungi Pemohon</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
