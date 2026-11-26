export type FieldType =
  | 'text'
  | 'email'
  | 'tel'
  | 'textarea'
  | 'select'
  | 'checkbox-grid'
  | 'date';

export interface FormField {
  id: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  required?: boolean;
  width: 'half' | 'full';
  options?: string[];
  defaultValue?: string;
  hideLabel?: boolean;
}

export interface FormSection {
  id: string;
  title: string;
  enabled: boolean;
  fields: FormField[];
}

export type BackdropTheme = 'cool-blue' | 'slate-neutral' | 'clean-white';
export type CardWidth = '760px' | '900px' | '100%';

export interface FirebaseEmbedConfig {
  enabled: boolean;
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  firestoreDatabaseId: string;
  collectionName: string;
}

export interface FormConfig {
  id: string;
  title: string;
  subtitle: string;
  submitButtonText: string;
  accentColor: string;
  backdropTheme: BackdropTheme;
  cardWidth: CardWidth;
  whatsappNumber: string;
  appsScriptUrl: string;
  bloggerDomainHint: string;
  footerNote: string;
  firebaseEmbed?: FirebaseEmbedConfig;
  sections: FormSection[];
}

export type FormValues = Record<string, string | string[]>;

export interface SubmissionRecord {
  id: string;
  submittedAt: string;
  formTitle: string;
  applicantName: string;
  organization: string;
  whatsapp: string;
  appName: string;
  values: FormValues;
}

export interface SavedBuilderProject {
  id: string;
  ownerId: string;
  config: FormConfig;
  updatedAt?: string;
}

export type ActiveWorkspaceView =
  | 'builder'
  | 'blogger-export'
  | 'apps-script'
  | 'firebase'
  | 'submissions';

export type BloggerExportFormat = 'blogger-page' | 'standalone-html' | 'blogger-iframe';
