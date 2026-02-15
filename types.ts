export enum Role {
  USER = 'user',
  MODEL = 'model',
  SYSTEM = 'system'
}

export enum OperationalMode {
  DEFAULT = 'Default',
  THINKING = 'Thinking Mode',
  DEEP_RESEARCH = 'Deep Research',
  WEB_SEARCH = 'Web Search',
  STUDY_LEARN = 'Study & Learn',
  CREATIVE = 'Creative/Make',
  IMAGE_GEN = 'Image Generation'
}

export interface Attachment {
  mimeType: string;
  data: string; // Base64
  name?: string;
}

export interface Message {
  id: string;
  role: Role;
  text: string;
  attachments?: Attachment[];
  timestamp: number;
  isError?: boolean;
}

export interface ChatSession {
  id: string;
  messages: Message[];
  title: string;
  lastUpdated: number;
  isPinned?: boolean;
}

export interface LibraryItem {
  id: string;
  data: string; // Base64
  prompt: string;
  timestamp: number;
}

export type AppView = 'HOME' | 'CHAT' | 'VOICE' | 'SETTINGS' | 'LIBRARY';
export type SettingsView = 'MAIN' | 'PROFILE' | 'THEME' | 'FONT' | 'LANGUAGE';

export interface UserSettings {
  name: string;
  avatar: string | null;
  theme: 'light' | 'dark';
  font: 'default' | 'system';
  language: string;
}