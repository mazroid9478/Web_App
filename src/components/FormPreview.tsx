import { FormEvent, useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  Globe,
  Monitor,
  Printer,
  RotateCcw,
  Smartphone,
  X,
} from 'lucide-react';
import { FormConfig, FormField, FormValues } from '../types/builder';
import { formatWhatsAppBrief } from '../utils/codeGenerators';

interface FormPreviewProps {
  config: FormConfig;
  onSubmitForm: (values: FormValues) => void;
  onGoToExport: () => void;
}

type PreviewViewport = 'desktop' | 'blogger' | 'mobile';

export function FormPreview({
  config,
  onSubmitForm,
  onGoToExport,
}: FormPreviewProps) {
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [values, setValues] = useState<FormValues>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedBrief, setSubmittedBrief] = useState<string | null>(null);
  const [copiedBrief, setCopiedBrief] = useState(false);

  // Keep select defaults initialized cleanly
  useEffect(() => {
    setValues((prev) => {
      const next = { ...prev };
      for (const sec of config.sections) {
        for (const f of sec.fields) {
          if (f.type === 'select' && next[f.id] === undefined) {
            next[f.id] = f.defaultValue || f.options?.[0] || 'Ya';
          }
        }
      }
      return next;
    });
  }, [config.sections]);

  const setFieldValue = (fieldId: string, val: string | string[]) => {
    setValues((prev) => ({ ...prev, [fieldId]: val }));
  };

  const toggleCheckbox = (fieldId: string, option: string) => {
    setValues((prev) => {
      const current = Array.isArray(prev[fieldId]) ? (prev[fieldId] as string[]) : [];
      if (current.includes(option)) {
        return { ...prev, [fieldId]: current.filter((o) => o !== option) };
      }
      return { ...prev, [fieldId]: [...current, option] };
    });
  };

  const handleReset = () => {
    const initial: FormValues = {};
    for (const sec of config.sections) {
      for (const f of sec.fields) {
        if (f.type === 'select') {
          initial[f.id] = f.defaultValue || f.options?.[0] || 'Ya';
        }
      }
    }
    setValues(initial);
    setSubmittedBrief(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const brief = formatWhatsAppBrief(config, values);

    if (config.appsScriptUrl.trim()) {
      try {
        await fetch(config.appsScriptUrl.trim(), {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            formTitle: config.title,
            submittedAt: new Date().toISOString(),
            ...values,
          }),
        });
      } catch {
        // Fallback silently to local log & WhatsApp summary
      }
    }

    onSubmitForm(values);
    setSubmitting(false);
    setSubmittedBrief(brief);
  };

  const handleCopyBrief = () => {
    if (!submittedBrief) return;
    navigator.clipboard.writeText(submittedBrief);
    setCopiedBrief(true);
    setTimeout(() => setCopiedBrief(false), 1800);
  };

  const backdropClass =
    config.backdropTheme === 'cool-blue'
      ? 'bg-[#EEF4FB]'
      : config.backdropTheme === 'slate-neutral'
        ? 'bg-slate-100'
        : 'bg-white';

  const cleanWaNumber = config.whatsappNumber.replace(/[^0-9]/g, '');
  const waHref = submittedBrief
    ? `https://wa.me/${cleanWaNumber}?text=${encodeURIComponent(submittedBrief)}`
    : '#';

  const renderField = (field: FormField) => {
    const colSpan =
      field.width === 'half' && viewport !== 'mobile'
        ? 'sm:col-span-1 col-span-2'
        : 'col-span-2';

    const val = values[field.id];

    return (
      <div key={field.id} className={colSpan}>
        {!field.hideLabel && (
          <label
            htmlFor={`prev_${field.id}`}
            className="block text-[13px] font-semibold text-slate-700 mb-1.5"
          >
            {field.label}
            {field.required && <span className="text-red-600 ml-0.5">*</span>}
          </label>
        )}

        {field.type === 'textarea' && (
          <textarea
            id={`prev_${field.id}`}
            rows={3}
            required={field.required}
            value={typeof val === 'string' ? val : ''}
            onChange={(e) => setFieldValue(field.id, e.target.value)}
            placeholder={field.placeholder || ''}
            className="w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-shadow"
            style={{
              ['--tw-ring-color' as string]: `${config.accentColor}33`,
              borderColor: undefined,
            }}
          />
        )}

        {field.type === 'select' && (
          <select
            id={`prev_${field.id}`}
            required={field.required}
            value={typeof val === 'string' ? val : field.defaultValue || 'Ya'}
            onChange={(e) => setFieldValue(field.id, e.target.value)}
            className="w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2"
            style={{
              ['--tw-ring-color' as string]: `${config.accentColor}33`,
            }}
          >
            {(field.options || ['Ya', 'Tidak']).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        )}

        {field.type === 'checkbox-grid' && (
          <div
            className={`grid gap-3 ${
              viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {(field.options || []).map((opt) => {
              const checked = Array.isArray(val) && val.includes(opt);
              return (
                <label
                  key={opt}
                  className={`flex items-center gap-3 rounded-[10px] border px-3.5 py-3 text-sm font-medium cursor-pointer transition-colors ${
                    checked
                      ? 'border-slate-400 bg-slate-50 text-slate-900'
                      : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCheckbox(field.id, opt)}
                    className="h-4 w-4 rounded cursor-pointer"
                    style={{ accentColor: config.accentColor }}
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </div>
        )}

        {(field.type === 'text' ||
          field.type === 'email' ||
          field.type === 'tel' ||
          field.type === 'date') && (
          <input
            id={`prev_${field.id}`}
            type={field.type}
            required={field.required}
            value={typeof val === 'string' ? val : ''}
            onChange={(e) => setFieldValue(field.id, e.target.value)}
            placeholder={field.placeholder || ''}
            className="w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2"
            style={{
              ['--tw-ring-color' as string]: `${config.accentColor}33`,
            }}
          />
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-2.5">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setViewport('desktop')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              viewport === 'desktop'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>Preview Penuh</span>
          </button>
          <button
            type="button"
            onClick={() => setViewport('blogger')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              viewport === 'blogger'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>Simulasi Blogger</span>
          </button>
          <button
            type="button"
            onClick={() => setViewport('mobile')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              viewport === 'mobile'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>Mobile</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:border-slate-300 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Isian</span>
          </button>
          <button
            type="button"
            onClick={onGoToExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Ambil Kode Upload Blogger</span>
          </button>
        </div>
      </div>

      <div
        className={`flex-1 overflow-y-auto px-4 py-8 sm:px-8 transition-colors ${backdropClass}`}
      >
        <div
          className={`mx-auto transition-all duration-200 ${
            viewport === 'mobile' ? 'max-w-[400px]' : ''
          }`}
          style={{
            maxWidth:
              viewport === 'mobile'
                ? '400px'
                : config.cardWidth === '100%'
                  ? '100%'
                  : viewport === 'blogger'
                    ? '920px'
                    : config.cardWidth,
          }}
        >
          {viewport === 'blogger' && (
            <div className="mb-4 overflow-hidden rounded-t-xl border border-slate-200 bg-white">
              <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-100 px-4 py-2 text-xs text-slate-600">
                <Globe className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                <span className="font-mono truncate">
                  https://{config.bloggerDomainHint || 'bloganda.blogspot.com'}/p/form-request.html
                </span>
              </div>
              <div className="flex items-center justify-between px-6 py-3 bg-white">
                <span className="text-sm font-semibold text-slate-800">
                  {config.bloggerDomainHint || 'Blog Anda'}
                </span>
                <span className="text-xs text-slate-500">Halaman Blogger</span>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-10 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.08)]">
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              {config.title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">
              {config.subtitle}
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-8">
              {config.sections
                .filter((sec) => sec.enabled)
                .map((section) => (
                  <section key={section.id}>
                    <h2 className="border-b border-slate-200 pb-2.5 text-base font-semibold text-slate-800 mb-4">
                      {section.title}
                    </h2>
                    <div className="grid grid-cols-2 gap-x-5 gap-y-4">
                      {section.fields.map(renderField)}
                    </div>
                  </section>
                ))}

              <div className="border-t border-slate-200 pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-slate-500">{config.footerNote}</p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center rounded-[10px] px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                  style={{ backgroundColor: config.accentColor }}
                >
                  {submitting ? 'Memproses...' : config.submitButtonText}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {submittedBrief && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Request Berhasil Dicatat
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Data tersimpan di tab Data Request dan siap dikirim ke WhatsApp admin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubmittedBrief(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <pre className="mt-4 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed">
              {submittedBrief}
            </pre>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Cetak / PDF</span>
              </button>
              <button
                type="button"
                onClick={handleCopyBrief}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copiedBrief ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Salin Ringkasan</span>
                  </>
                )}
              </button>
              {cleanWaNumber && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                  style={{ backgroundColor: config.accentColor }}
                >
                  <span>Kirim via WhatsApp</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
