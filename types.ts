
export enum AIModel {
  AUTO = 'auto',
  GEMINI_PRO = 'gemini-3-pro-preview',
  GEMINI_FLASH = 'gemini-3-flash-preview',
  GPT4_SIM = 'gpt-4-simulation',
  CLAUDE_SIM = 'claude-simulation'
}

export enum AppMode {
  CHAT = 'chat',
  CODE = 'code',
  RESEARCH = 'research',
  CREATIVE = 'creative'
}

export interface Attachment {
  data: string; // Base64
  mimeType: string;
  name: string;
}

export interface MessagePart {
  id: string;
  model: string;
  content: string;
  timestamp: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  mode?: AppMode;
  attachment?: Attachment;
  isSynthesized?: boolean;
  modelContributions?: MessagePart[];
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  lastModified: number;
}

export interface OrchestrationResult {
  finalAnswer: string;
  contributions: MessagePart[];
}
