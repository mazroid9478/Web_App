import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Plus,
  RotateCcw,
  Trash2,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import {
  BackdropTheme,
  CardWidth,
  FieldType,
  FormConfig,
  FormField,
  FormSection,
} from '../types/builder';
import { PRESET_TEMPLATES } from '../data/defaultConfig';

interface BuilderSidebarProps {
  config: FormConfig;
  onChange: (next: FormConfig) => void;
  onResetDefault: () => void;
}

type SidebarTab = 'konten' | 'tampilan' | 'template';

const ACCENT_SWATCHES = [
  { name: 'Biru', hex: '#2563EB' },
  { name: 'Slate', hex: '#0F172A' },
  { name: 'Hijau', hex: '#059669' },
  { name: 'Indigo', hex: '#4F46E5' },
  { name: 'Merah', hex: '#DC2626' },
];

export function BuilderSidebar({
  config,
  onChange,
  onResetDefault,
}: BuilderSidebarProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>('konten');
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>('sec-1');

  const updateRoot = <K extends keyof FormConfig>(key: K, value: FormConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  const updateSection = (sectionId: string, updater: (sec: FormSection) => FormSection) => {
    onChange({
      ...config,
      sections: config.sections.map((s) => (s.id === sectionId ? updater(s) : s)),
    });
  };

  const addSection = () => {
    const nextNum = config.sections.length + 1;
    const newId = `sec-${Date.now()}`;
    const newSec: FormSection = {
      id: newId,
      title: `${nextNum}. Bagian Baru`,
      enabled: true,
      fields: [
        {
          id: `kolom_${Date.now()}`,
          label: 'Kolom Isian Baru',
          type: 'text',
          placeholder: 'Masukkan detail...',
          required: false,
          width: 'full',
        },
      ],
    };
    onChange({ ...config, sections: [...config.sections, newSec] });
    setExpandedSectionId(newId);
  };

  const addField = (sectionId: string) => {
    const newField: FormField = {
      id: `field_${Date.now()}`,
      label: 'Pertanyaan Baru',
      type: 'text',
      placeholder: '',
      required: false,
      width: 'half',
    };
    updateSection(sectionId, (sec) => ({
      ...sec,
      fields: [...sec.fields, newField],
    }));
  };

  const updateField = (
    sectionId: string,
    fieldId: string,
    patch: Partial<FormField>
  ) => {
    updateSection(sectionId, (sec) => ({
      ...sec,
      fields: sec.fields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)),
    }));
  };

  const removeField = (sectionId: string, fieldId: string) => {
    updateSection(sectionId, (sec) => ({
      ...sec,
      fields: sec.fields.filter((f) => f.id !== fieldId),
    }));
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= config.sections.length) return;
    const next = [...config.sections];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange({ ...config, sections: next });
  };

  const removeSection = (sectionId: string) => {
    if (config.sections.length <= 1) return;
    onChange({
      ...config,
      sections: config.sections.filter((s) => s.id !== sectionId),
    });
  };

  return (
    <aside className="w-full lg:w-[380px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white flex flex-col">
      <div className="p-4 border-b border-slate-200">
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              { id: 'konten', label: 'Konten' },
              { id: 'tampilan', label: 'Tampilan' },
              { id: 'template', label: 'Template' },
            ] as { id: SidebarTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {activeTab === 'konten' && (
          <>
            <div className="space-y-3.5">
              <h2 className="text-sm font-semibold text-slate-900">Identitas WebApp</h2>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Judul Formulir
                </label>
                <input
                  type="text"
                  value={config.title}
                  onChange={(e) => updateRoot('title', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={2}
                  value={config.subtitle}
                  onChange={(e) => updateRoot('subtitle', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Teks Tombol Kirim
                </label>
                <input
                  type="text"
                  value={config.submitButtonText}
                  onChange={(e) => updateRoot('submitButtonText', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 space-y-3.5">
              <h2 className="text-sm font-semibold text-slate-900">Tujuan Pengiriman Data</h2>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  No WhatsApp Admin (Format 628...)
                </label>
                <input
                  type="tel"
                  value={config.whatsappNumber}
                  onChange={(e) => updateRoot('whatsappNumber', e.target.value)}
                  placeholder="6281234567890"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Isian pengguna otomatis dirangkum ke link WhatsApp ini.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  URL Web App Google Apps Script (Opsional)
                </label>
                <input
                  type="url"
                  value={config.appsScriptUrl}
                  onChange={(e) => updateRoot('appsScriptUrl', e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Jika diisi, data juga tersimpan otomatis ke Google Sheets Anda.
                </p>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Struktur Bagian & Kolom
                </h2>
                <button
                  type="button"
                  onClick={addSection}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Bagian</span>
                </button>
              </div>

              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                {config.sections.map((section, sIdx) => {
                  const isOpen = expandedSectionId === section.id;
                  return (
                    <div key={section.id} className="bg-white">
                      <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-slate-50/70">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSectionId(isOpen ? null : section.id)
                          }
                          className="flex flex-1 items-center gap-2 text-left text-xs font-semibold text-slate-800 truncate cursor-pointer"
                        >
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-slate-500 shrink-0" />
                          )}
                          <span className="truncate">{section.title}</span>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveSection(sIdx, -1)}
                            disabled={sIdx === 0}
                            title="Pindah ke atas"
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSection(sIdx, 1)}
                            disabled={sIdx === config.sections.length - 1}
                            title="Pindah ke bawah"
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="checkbox"
                            checked={section.enabled}
                            onChange={(e) =>
                              updateSection(section.id, (sec) => ({
                                ...sec,
                                enabled: e.target.checked,
                              }))
                            }
                            title="Tampilkan bagian ini"
                            className="h-3.5 w-3.5 accent-blue-600 cursor-pointer ml-1"
                          />
                        </div>
                      </div>

                      {isOpen && (
                        <div className="p-3 space-y-3 border-t border-slate-200 bg-white">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={section.title}
                              onChange={(e) =>
                                updateSection(section.id, (sec) => ({
                                  ...sec,
                                  title: e.target.value,
                                }))
                              }
                              className="flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                            />
                            {config.sections.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeSection(section.id)}
                                title="Hapus bagian"
                                className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>

                          <div className="space-y-2.5">
                            {section.fields.map((field) => (
                              <div
                                key={field.id}
                                className="rounded-md border border-slate-200 p-2.5 space-y-2 bg-slate-50/40"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <input
                                    type="text"
                                    value={field.label}
                                    onChange={(e) =>
                                      updateField(section.id, field.id, {
                                        label: e.target.value,
                                      })
                                    }
                                    className="flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => removeField(section.id, field.id)}
                                    title="Hapus kolom"
                                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                  <select
                                    value={field.type}
                                    onChange={(e) =>
                                      updateField(section.id, field.id, {
                                        type: e.target.value as FieldType,
                                      })
                                    }
                                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
                                  >
                                    <option value="text">Teks Singkat</option>
                                    <option value="textarea">Paragraf</option>
                                    <option value="tel">No Telepon / WA</option>
                                    <option value="email">Email</option>
                                    <option value="select">Pilihan Dropdown</option>
                                    <option value="checkbox-grid">Kotak Centang</option>
                                    <option value="date">Tanggal</option>
                                  </select>

                                  <select
                                    value={field.width}
                                    onChange={(e) =>
                                      updateField(section.id, field.id, {
                                        width: e.target.value as 'half' | 'full',
                                      })
                                    }
                                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
                                  >
                                    <option value="half">Setengah Lebar (1/2)</option>
                                    <option value="full">Lebar Penuh</option>
                                  </select>
                                </div>

                                {(field.type === 'select' ||
                                  field.type === 'checkbox-grid') && (
                                  <div>
                                    <label className="block text-[11px] text-slate-500 mb-0.5">
                                      Opsi (pisahkan dengan koma)
                                    </label>
                                    <input
                                      type="text"
                                      value={(field.options || []).join(', ')}
                                      onChange={(e) =>
                                        updateField(section.id, field.id, {
                                          options: e.target.value
                                            .split(',')
                                            .map((v) => v.trim())
                                            .filter(Boolean),
                                        })
                                      }
                                      className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
                                    />
                                  </div>
                                )}

                                {field.type !== 'select' &&
                                  field.type !== 'checkbox-grid' &&
                                  field.type !== 'date' && (
                                    <input
                                      type="text"
                                      value={field.placeholder || ''}
                                      onChange={(e) =>
                                        updateField(section.id, field.id, {
                                          placeholder: e.target.value,
                                        })
                                      }
                                      placeholder="Teks contoh (placeholder)..."
                                      className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
                                    />
                                  )}

                                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(field.required)}
                                    onChange={(e) =>
                                      updateField(section.id, field.id, {
                                        required: e.target.checked,
                                      })
                                    }
                                    className="h-3.5 w-3.5 accent-blue-600"
                                  />
                                  <span>Wajib diisi</span>
                                </label>
                              </div>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => addField(section.id)}
                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-dashed border-slate-300 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-400 hover:text-slate-900 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Tambah Kolom di Bagian Ini</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {activeTab === 'tampilan' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 mb-3">
                Warna Utama Tombol & Fokus
              </h2>
              <div className="flex flex-wrap items-center gap-2.5">
                {ACCENT_SWATCHES.map((swatch) => {
                  const selected =
                    config.accentColor.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => updateRoot('accentColor', swatch.hex)}
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        selected
                          ? 'border-slate-900 bg-slate-50 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-sm shrink-0"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <span>{swatch.name}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <input
                  type="color"
                  value={config.accentColor}
                  onChange={(e) => updateRoot('accentColor', e.target.value)}
                  className="h-9 w-12 rounded border border-slate-300 bg-white p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  value={config.accentColor}
                  onChange={(e) => updateRoot('accentColor', e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono text-slate-800"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-2.5">
                Latar Belakang Kanvas
              </h2>
              <div className="grid grid-cols-1 gap-2">
                {(
                  [
                    { id: 'cool-blue', label: 'Biru Lembut (Sesuai Contoh)' },
                    { id: 'slate-neutral', label: 'Abu Netral Modern' },
                    { id: 'clean-white', label: 'Putih Bersih (Minimalis Blogger)' },
                  ] as { id: BackdropTheme; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateRoot('backdropTheme', item.id)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                      config.backdropTheme === item.id
                        ? 'border-blue-600 bg-blue-50/50 text-slate-900'
                        : 'border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span>{item.label}</span>
                    {config.backdropTheme === item.id && (
                      <span className="text-blue-600 font-semibold">Aktif</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-2.5">
                Lebar Kartu Formulir di Blogger
              </h2>
              <div className="grid grid-cols-3 gap-2">
                {(['760px', '900px', '100%'] as CardWidth[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => updateRoot('cardWidth', w)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                      config.cardWidth === w
                        ? 'border-blue-600 bg-blue-50/50 text-slate-900'
                        : 'border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {w === '100%' ? 'Penuh' : w}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Alamat Blog Blogger Anda (untuk Preview)
              </label>
              <input
                type="text"
                value={config.bloggerDomainHint}
                onChange={(e) => updateRoot('bloggerDomainHint', e.target.value)}
                placeholder="namabloganda.blogspot.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-800 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="border-t border-slate-200 pt-5">
              <button
                type="button"
                onClick={onResetDefault}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Kembalikan Pengaturan Awal</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'template' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 leading-relaxed">
              Pilih template awal sesuai kebutuhan website Blogger Anda. Setelah dipilih,
              Anda tetap dapat mengubah seluruh kolom di tab Konten.
            </p>
            <div className="space-y-2.5">
              {PRESET_TEMPLATES.map((tpl) => {
                const isSelected = config.id === tpl.config.id;
                return (
                  <button
                    key={tpl.config.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...tpl.config,
                        whatsappNumber: config.whatsappNumber,
                        appsScriptUrl: config.appsScriptUrl,
                        bloggerDomainHint: config.bloggerDomainHint,
                      })
                    }
                    className={`w-full text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">
                        {tpl.label}
                      </span>
                      {isSelected && (
                        <span className="text-[11px] font-semibold text-blue-600">
                          Terpilih
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {tpl.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
