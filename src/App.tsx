/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_WEBAPP_CONFIG,
  INITIAL_SAMPLE_SUBMISSIONS,
} from './data/defaultConfig';
import {
  ActiveWorkspaceView,
  FormConfig,
  FormValues,
  SavedBuilderProject,
  SubmissionRecord,
} from './types/builder';
import { generateBloggerHtml } from './utils/codeGenerators';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutFirebase,
} from './firebase';
import { TopBar } from './components/TopBar';
import { BuilderSidebar } from './components/BuilderSidebar';
import { FormPreview } from './components/FormPreview';
import { BloggerExportView } from './components/BloggerExportView';
import { AppsScriptView } from './components/AppsScriptView';
import { FirebaseSettingsView } from './components/FirebaseSettingsView';
import { SubmissionsView } from './components/SubmissionsView';

const STORAGE_CONFIG_KEY = 'wab_blogger_config_v1';
const STORAGE_SUBMISSIONS_KEY = 'wab_blogger_submissions_v1';

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function buildConfigPayload(
  cfg: FormConfig,
  configId: string,
  ownerId: string,
  isNew: boolean
) {
  const safeEmbed = cfg.firebaseEmbed
    ? {
        enabled: Boolean(cfg.firebaseEmbed.enabled),
        apiKey: String(cfg.firebaseEmbed.apiKey || '').slice(0, 200),
        authDomain: String(cfg.firebaseEmbed.authDomain || '').slice(0, 200),
        projectId: String(cfg.firebaseEmbed.projectId || '').slice(0, 128),
        appId: String(cfg.firebaseEmbed.appId || '').slice(0, 200),
        firestoreDatabaseId: String(
          cfg.firebaseEmbed.firestoreDatabaseId || ''
        ).slice(0, 128),
        collectionName: String(
          cfg.firebaseEmbed.collectionName || 'webapp_requests'
        ).slice(0, 80),
      }
    : undefined;

  const payload: Record<string, unknown> = {
    id: configId,
    ownerId,
    title: (cfg.title || 'Form Request WebApp').slice(0, 160),
    subtitle: (cfg.subtitle || '').slice(0, 400),
    submitButtonText: (cfg.submitButtonText || 'Kirim').slice(0, 80),
    accentColor: (cfg.accentColor || '#2563EB').slice(0, 20),
    backdropTheme: cfg.backdropTheme || 'cool-blue',
    cardWidth: cfg.cardWidth || '760px',
    whatsappNumber: (cfg.whatsappNumber || '').slice(0, 30),
    appsScriptUrl: (cfg.appsScriptUrl || '').slice(0, 500),
    bloggerDomainHint: (cfg.bloggerDomainHint || '').slice(0, 200),
    footerNote: (cfg.footerNote || '').slice(0, 300),
    sections: cfg.sections.slice(0, 20),
    updatedAt: serverTimestamp(),
  };

  if (safeEmbed) {
    payload.firebaseEmbed = safeEmbed;
  }

  if (isNew) {
    payload.createdAt = serverTimestamp();
  }

  return payload;
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveWorkspaceView>('builder');
  const [copiedQuick, setCopiedQuick] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [savedProjects, setSavedProjects] = useState<SavedBuilderProject[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  const [config, setConfig] = useState<FormConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CONFIG_KEY);
      if (saved) return JSON.parse(saved) as FormConfig;
    } catch {
      // ignore storage errors
    }
    return DEFAULT_WEBAPP_CONFIG;
  });

  const [localSubmissions, setLocalSubmissions] = useState<SubmissionRecord[]>(
    () => {
      try {
        const saved = localStorage.getItem(STORAGE_SUBMISSIONS_KEY);
        if (saved) return JSON.parse(saved) as SubmissionRecord[];
      } catch {
        // ignore storage errors
      }
      return INITIAL_SAMPLE_SUBMISSIONS;
    }
  );

  const [cloudSubmissions, setCloudSubmissions] = useState<SubmissionRecord[]>(
    []
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // ignore storage errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_SUBMISSIONS_KEY,
        JSON.stringify(localSubmissions)
      );
    } catch {
      // ignore storage errors
    }
  }, [localSubmissions]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser && nextUser.email) {
        const userPath = `users/${nextUser.uid}`;
        const userRef = doc(db, 'users', nextUser.uid);
        try {
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              uid: nextUser.uid,
              displayName: (nextUser.displayName || '').slice(0, 120),
              email: nextUser.email.slice(0, 200),
              photoURL: (nextUser.photoURL || '').slice(0, 500),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(userRef, {
              displayName: (nextUser.displayName || '').slice(0, 120),
              email: nextUser.email.slice(0, 200),
              photoURL: (nextUser.photoURL || '').slice(0, 500),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, userPath);
        }
      } else {
        setSavedProjects([]);
        setCloudSubmissions([]);
        setActiveProjectId(null);
      }
    });

    return () => unsubscribe();
  }, []);

  // Attach Firestore real-time listeners only when auth is ready and user is signed in
  useEffect(() => {
    if (!authReady || !user) return;

    const configsPath = `users/${user.uid}/configs`;
    const configsQuery = query(
      collection(db, 'users', user.uid, 'configs'),
      where('ownerId', '==', user.uid)
    );

    const unsubConfigs = onSnapshot(
      configsQuery,
      (snapshot) => {
        const items: SavedBuilderProject[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const loadedConfig: FormConfig = {
            id: String(data.id || docSnap.id),
            title: String(data.title || 'Form Request Pembuatan WebApp'),
            subtitle: String(data.subtitle || ''),
            submitButtonText: String(data.submitButtonText || 'Kirim'),
            accentColor: String(data.accentColor || '#2563EB'),
            backdropTheme:
              (data.backdropTheme as FormConfig['backdropTheme']) || 'cool-blue',
            cardWidth: (data.cardWidth as FormConfig['cardWidth']) || '760px',
            whatsappNumber: String(data.whatsappNumber || ''),
            appsScriptUrl: String(data.appsScriptUrl || ''),
            bloggerDomainHint: String(data.bloggerDomainHint || ''),
            footerNote: String(data.footerNote || ''),
            firebaseEmbed: data.firebaseEmbed
              ? {
                  enabled: Boolean(data.firebaseEmbed.enabled),
                  apiKey: String(data.firebaseEmbed.apiKey || ''),
                  authDomain: String(data.firebaseEmbed.authDomain || ''),
                  projectId: String(data.firebaseEmbed.projectId || ''),
                  appId: String(data.firebaseEmbed.appId || ''),
                  firestoreDatabaseId: String(
                    data.firebaseEmbed.firestoreDatabaseId || ''
                  ),
                  collectionName: String(
                    data.firebaseEmbed.collectionName || 'webapp_requests'
                  ),
                }
              : undefined,
            sections: Array.isArray(data.sections)
              ? data.sections
              : DEFAULT_WEBAPP_CONFIG.sections,
          };
          return {
            id: docSnap.id,
            ownerId: String(data.ownerId || user.uid),
            config: loadedConfig,
          };
        });
        setSavedProjects(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, configsPath);
      }
    );

    const submissionsPath = `users/${user.uid}/submissions`;
    const submissionsQuery = query(
      collection(db, 'users', user.uid, 'submissions'),
      where('ownerId', '==', user.uid)
    );

    const unsubSubmissions = onSnapshot(
      submissionsQuery,
      (snapshot) => {
        const rows: SubmissionRecord[] = snapshot.docs
          .map((docSnap) => {
            const data = docSnap.data();
            return {
              id: String(data.id || docSnap.id),
              submittedAt: String(data.submittedAt || new Date().toISOString()),
              formTitle: String(data.formTitle || 'Form Request WebApp'),
              applicantName: String(data.applicantName || ''),
              organization: String(data.organization || ''),
              whatsapp: String(data.whatsapp || ''),
              appName: String(data.appName || ''),
              values: (data.values as FormValues) || {},
            };
          })
          .sort(
            (a, b) =>
              new Date(b.submittedAt).getTime() -
              new Date(a.submittedAt).getTime()
          );
        setCloudSubmissions(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, submissionsPath);
      }
    );

    return () => {
      unsubConfigs();
      unsubSubmissions();
    };
  }, [authReady, user]);

  const activeSubmissions = user ? cloudSubmissions : localSubmissions;

  const handleQuickCopyBlogger = () => {
    const html = generateBloggerHtml(config, 'blogger-page');
    navigator.clipboard.writeText(html);
    setCopiedQuick(true);
    setTimeout(() => setCopiedQuick(false), 2000);
  };

  const handleSubmitForm = async (values: FormValues) => {
    const getFirstText = (candidates: string[]) => {
      for (const key of candidates) {
        const val = values[key];
        if (typeof val === 'string' && val.trim()) return val.trim();
      }
      return '';
    };

    const subId = sanitizeId(`req-${Date.now()}`, 'req');
    const record: SubmissionRecord = {
      id: subId,
      submittedAt: new Date().toISOString(),
      formTitle: config.title,
      applicantName:
        getFirstText(['nama_lengkap', 'nama_pemesan', 'nama_siswa']) ||
        'Pengguna Preview',
      organization: getFirstText(['nama_usaha', 'nama_brand', 'asal_sekolah']),
      whatsapp: getFirstText(['no_whatsapp', 'wa_pemesan', 'wa_siswa']),
      appName:
        getFirstText(['nama_aplikasi', 'paket_layanan', 'program_kelas']) ||
        config.title,
      values,
    };

    if (user) {
      const docPath = `users/${user.uid}/submissions/${subId}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'submissions', subId), {
          id: subId,
          ownerId: user.uid,
          formTitle: record.formTitle.slice(0, 160),
          applicantName: record.applicantName.slice(0, 160),
          organization: record.organization.slice(0, 160),
          whatsapp: record.whatsapp.slice(0, 40),
          appName: record.appName.slice(0, 160),
          values: record.values,
          submittedAt: record.submittedAt.slice(0, 64),
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, docPath);
      }
    } else {
      setLocalSubmissions((prev) => [record, ...prev]);
    }
  };

  const handleDeleteSubmission = async (id: string) => {
    if (user) {
      const safeId = sanitizeId(id, 'req');
      const docPath = `users/${user.uid}/submissions/${safeId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'submissions', safeId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      }
    } else {
      setLocalSubmissions((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const handleCreateProjectInFirestore = async (projectName: string) => {
    if (!user) return;
    const configId = sanitizeId(`cfg-${Date.now()}`, 'cfg');
    const nextConfig: FormConfig = {
      ...config,
      id: configId,
      title: projectName.slice(0, 160),
    };
    const docPath = `users/${user.uid}/configs/${configId}`;
    try {
      await setDoc(
        doc(db, 'users', user.uid, 'configs', configId),
        buildConfigPayload(nextConfig, configId, user.uid, true)
      );
      setConfig(nextConfig);
      setActiveProjectId(configId);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  };

  const handleUpdateProjectInFirestore = async (projectId: string) => {
    if (!user) return;
    const safeId = sanitizeId(projectId, 'cfg');
    const docPath = `users/${user.uid}/configs/${safeId}`;
    try {
      const payload = buildConfigPayload(config, safeId, user.uid, false);
      delete payload.id;
      delete payload.ownerId;
      await updateDoc(doc(db, 'users', user.uid, 'configs', safeId), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  };

  const handleLoadProjectFromFirestore = (project: SavedBuilderProject) => {
    setConfig(project.config);
    setActiveProjectId(project.id);
    setActiveView('builder');
  };

  const handleDeleteProjectFromFirestore = async (projectId: string) => {
    if (!user) return;
    const safeId = sanitizeId(projectId, 'cfg');
    const docPath = `users/${user.uid}/configs/${safeId}`;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'configs', safeId));
      if (activeProjectId === projectId) {
        setActiveProjectId(null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
    }
  };

  const handleResetDefault = () => {
    setConfig(DEFAULT_WEBAPP_CONFIG);
    setActiveProjectId(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onQuickCopyBlogger={handleQuickCopyBlogger}
        copiedQuick={copiedQuick}
        submissionCount={activeSubmissions.length}
      />

      <div className="md:hidden flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2">
        {(
          [
            { id: 'builder', label: 'Builder' },
            { id: 'blogger-export', label: 'Kode Blogger' },
            { id: 'apps-script', label: 'Apps Script' },
            { id: 'firebase', label: 'Firebase' },
            { id: 'submissions', label: `Data (${activeSubmissions.length})` },
          ] as { id: ActiveWorkspaceView; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveView(item.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
              activeView === item.id
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <main className="flex-1 flex flex-col">
        {activeView === 'builder' && (
          <div className="flex-1 flex flex-col lg:flex-row min-h-[calc(100vh-4rem)]">
            <BuilderSidebar
              config={config}
              onChange={setConfig}
              onResetDefault={handleResetDefault}
            />
            <FormPreview
              config={config}
              onSubmitForm={handleSubmitForm}
              onGoToExport={() => setActiveView('blogger-export')}
            />
          </div>
        )}

        {activeView === 'blogger-export' && <BloggerExportView config={config} />}

        {activeView === 'apps-script' && (
          <AppsScriptView
            config={config}
            onUpdateAppsScriptUrl={(url) =>
              setConfig((prev) => ({ ...prev, appsScriptUrl: url }))
            }
          />
        )}

        {activeView === 'firebase' && (
          <FirebaseSettingsView
            user={user}
            authReady={authReady}
            onSignIn={async () => {
              await signInWithGoogle();
            }}
            onSignOut={async () => {
              await signOutFirebase();
            }}
            config={config}
            onChangeConfig={setConfig}
            savedProjects={savedProjects}
            activeProjectId={activeProjectId}
            onCreateProjectInFirestore={handleCreateProjectInFirestore}
            onUpdateProjectInFirestore={handleUpdateProjectInFirestore}
            onLoadProjectFromFirestore={handleLoadProjectFromFirestore}
            onDeleteProjectFromFirestore={handleDeleteProjectFromFirestore}
          />
        )}

        {activeView === 'submissions' && (
          <SubmissionsView
            config={config}
            submissions={activeSubmissions}
            onDeleteSubmission={handleDeleteSubmission}
            onGoToBuilder={() => setActiveView('builder')}
            isCloudSynced={Boolean(user)}
          />
        )}
      </main>
    </div>
  );
}
