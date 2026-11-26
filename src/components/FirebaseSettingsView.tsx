import { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Copy,
  Database,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { activeFirebaseConfig } from '../firebase';
import {
  FirebaseEmbedConfig,
  FormConfig,
  SavedBuilderProject,
} from '../types/builder';
import { generateBloggerFirestoreRules } from '../utils/codeGenerators';

interface FirebaseSettingsViewProps {
  user: User | null;
  authReady: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  config: FormConfig;
  onChangeConfig: (next: FormConfig) => void;
  savedProjects: SavedBuilderProject[];
  activeProjectId: string | null;
  onCreateProjectInFirestore: (projectName: string) => Promise<void>;
  onUpdateProjectInFirestore: (projectId: string) => Promise<void>;
  onLoadProjectFromFirestore: (project: SavedBuilderProject) => void;
  onDeleteProjectFromFirestore: (projectId: string) => Promise<void>;
}

const EMPTY_EMBED: FirebaseEmbedConfig = {
  enabled: false,
  apiKey: '',
  authDomain: '',
  projectId: '',
  appId: '',
  firestoreDatabaseId: '',
  collectionName: 'webapp_requests',
};

export function FirebaseSettingsView({
  user,
  authReady,
  onSignIn,
  onSignOut,
  config,
  onChangeConfig,
  savedProjects,
  activeProjectId,
  onCreateProjectInFirestore,
  onUpdateProjectInFirestore,
  onLoadProjectFromFirestore,
  onDeleteProjectFromFirestore,
}: FirebaseSettingsViewProps) {
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [copiedRules, setCopiedRules] = useState(false);

  const embed = config.firebaseEmbed || EMPTY_EMBED;

  const updateEmbed = (patch: Partial<FirebaseEmbedConfig>) => {
    onChangeConfig({
      ...config,
      firebaseEmbed: {
        ...embed,
        ...patch,
      },
    });
  };

  const handleFillFromActiveProject = () => {
    updateEmbed({
      enabled: true,
      apiKey: activeFirebaseConfig.apiKey || '',
      authDomain: activeFirebaseConfig.authDomain || '',
      projectId: activeFirebaseConfig.projectId || '',
      appId: activeFirebaseConfig.appId || '',
      firestoreDatabaseId: activeFirebaseConfig.firestoreDatabaseId || '',
      collectionName: embed.collectionName || 'webapp_requests',
    });
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setBusyAction('signin');
    try {
      await onSignIn();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk dengan Google. Silakan coba lagi.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateProject = async () => {
    const titleToUse = newProjectTitle.trim() || config.title;
    setBusyAction('create');
    try {
      await onCreateProjectInFirestore(titleToUse);
      setNewProjectTitle('');
    } finally {
      setBusyAction(null);
    }
  };

  const handleUpdateCurrent = async () => {
    if (!activeProjectId) return;
    setBusyAction('update');
    try {
      await onUpdateProjectInFirestore(activeProjectId);
    } finally {
      setBusyAction(null);
    }
  };

  const rulesCode = generateBloggerFirestoreRules(
    embed.collectionName || 'webapp_requests'
  );

  const handleCopyRules = () => {
    navigator.clipboard.writeText(rulesCode);
    setCopiedRules(true);
    setTimeout(() => setCopiedRules(false), 1800);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Pengaturan & Pembuatan Firebase
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Hubungkan akun Google untuk menyimpan proyek & data request ke Firestore, atau sematkan konfigurasi Firebase langsung ke kode Blogger Anda.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono">{activeFirebaseConfig.projectId}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">
              {activeFirebaseConfig.firestoreDatabaseId}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {!authReady
                ? 'Memeriksa sesi...'
                : user
                  ? `Tersinkron sebagai ${user.email}`
                  : 'Mode Penyimpanan Lokal'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-slate-900">
                  {user.displayName || 'Pengguna Google'}
                </p>
                <p className="text-[11px] text-slate-500">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={!authReady || busyAction === 'signin'}
              onClick={handleGoogleLogin}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>
                {busyAction === 'signin'
                  ? 'Menghubungkan...'
                  : 'Masuk dengan Google'}
              </span>
            </button>
          )}
        </div>
      </div>

      {authError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {authError}
        </div>
      )}

      {/* Bagian 1: Menu Pembuatan & Manajemen Proyek WebApp di Firestore */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Menu Pembuatan WebApp di Firestore
            </h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Simpan rancangan formulir WebApp yang sedang Anda buat ke database Firestore agar dapat dibuka kembali kapan saja dari perangkat lain.
            </p>
          </div>

          {!user ? (
            <div className="border-t border-slate-200 pt-4 space-y-3">
              <p className="text-xs text-slate-600">
                Masuk dengan akun Google Anda terlebih dahulu untuk membuat dan mengelola proyek WebApp di Cloud Firestore.
              </p>
              <button
                type="button"
                disabled={!authReady || busyAction === 'signin'}
                onClick={handleGoogleLogin}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Masuk untuk Mulai Menyimpan</span>
              </button>
            </div>
          ) : (
            <div className="border-t border-slate-200 pt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Proyek WebApp Baru
                </label>
                <input
                  type="text"
                  value={newProjectTitle}
                  onChange={(e) => setNewProjectTitle(e.target.value)}
                  placeholder={config.title}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={busyAction === 'create'}
                  onClick={handleCreateProject}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {busyAction === 'create'
                      ? 'Menyimpan...'
                      : 'Buat & Simpan ke Firestore'}
                  </span>
                </button>

                {activeProjectId && (
                  <button
                    type="button"
                    disabled={busyAction === 'update'}
                    onClick={handleUpdateCurrent}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>
                      {busyAction === 'update'
                        ? 'Memperbarui...'
                        : 'Perbarui Proyek Aktif'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Daftar Proyek WebApp Tersimpan
              </h3>
              <p className="text-xs text-slate-500">
                {user
                  ? `${savedProjects.length} konfigurasi tersimpan di akun Anda`
                  : 'Login diperlukan untuk memuat daftar proyek Firestore'}
              </p>
            </div>
            <Database className="h-4 w-4 text-slate-400" />
          </div>

          {!user || savedProjects.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {user
                ? 'Belum ada proyek WebApp yang disimpan ke Firestore. Gunakan tombol "Buat & Simpan ke Firestore" di samping untuk menyimpan form Anda.'
                : 'Silakan masuk dengan Google untuk melihat daftar konfigurasi yang tersimpan di Cloud Firestore.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {savedProjects.map((proj) => {
                const isCurrent = activeProjectId === proj.id;
                return (
                  <div
                    key={proj.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {proj.config.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {proj.config.sections.filter((s) => s.enabled).length} bagian
                        {' · '}
                        {proj.config.whatsappNumber || 'Tanpa WA'}
                        {isCurrent ? ' · Sedang Aktif' : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLoadProjectFromFirestore(proj)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Muat ke Builder
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProjectFromFirestore(proj.id)}
                        title="Hapus dari Firestore"
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Bagian 2: Pengaturan Firebase untuk Kode HTML Blogger */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-t border-slate-200 pt-8">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Pengaturan Firebase untuk Kode Blogger
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Jika diaktifkan, kode HTML Blogger yang diekspor otomatis menyimpan input pengunjung ke Firestore.
              </p>
            </div>
            <button
              type="button"
              onClick={handleFillFromActiveProject}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Isi Otomatis Project Ini
            </button>
          </div>

          <label className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3 cursor-pointer">
            <input
              type="checkbox"
              checked={embed.enabled}
              onChange={(e) => updateEmbed({ enabled: e.target.checked })}
              className="h-4 w-4 accent-blue-600 cursor-pointer"
            />
            <div>
              <span className="block text-xs font-semibold text-slate-900">
                Aktifkan Pengiriman ke Firebase Firestore di Kode Blogger
              </span>
              <span className="block text-[11px] text-slate-500">
                Menambahkan Firebase SDK ke tab Kode Blogger secara otomatis.
              </span>
            </div>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                API Key
              </label>
              <input
                type="text"
                value={embed.apiKey}
                onChange={(e) => updateEmbed({ apiKey: e.target.value })}
                placeholder="AIzaSy..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Project ID
              </label>
              <input
                type="text"
                value={embed.projectId}
                onChange={(e) => updateEmbed({ projectId: e.target.value })}
                placeholder="nama-project-anda"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Auth Domain
              </label>
              <input
                type="text"
                value={embed.authDomain}
                onChange={(e) => updateEmbed({ authDomain: e.target.value })}
                placeholder="nama-project.firebaseapp.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                App ID
              </label>
              <input
                type="text"
                value={embed.appId}
                onChange={(e) => updateEmbed({ appId: e.target.value })}
                placeholder="1:123456:web:abcdef"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Firestore Database ID (Opsional)
              </label>
              <input
                type="text"
                value={embed.firestoreDatabaseId}
                onChange={(e) =>
                  updateEmbed({ firestoreDatabaseId: e.target.value })
                }
                placeholder="(default)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Koleksi Tujuan
              </label>
              <input
                type="text"
                value={embed.collectionName}
                onChange={(e) => updateEmbed({ collectionName: e.target.value })}
                placeholder="webapp_requests"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Aturan Keamanan Blogger (Firestore Rules)
              </h3>
              <p className="text-xs text-slate-500">
                Tempel di Firebase Console jika memakai form publik di Blogger.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyRules}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
            >
              {copiedRules ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Salin Rules</span>
                </>
              )}
            </button>
          </div>

          <pre className="max-h-64 overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-4 text-[11px] font-mono text-slate-100 leading-relaxed">
            <code>{rulesCode}</code>
          </pre>
        </div>
      </section>
    </div>
  );
}
