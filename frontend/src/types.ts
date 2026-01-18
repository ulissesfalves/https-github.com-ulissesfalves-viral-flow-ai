// frontend/src/types.ts

export type LogEntry = {
  id: string;
  timestamp: string;
  message: string;
  level: 'info' | 'system' | 'success' | 'warning' | 'error';
};

export type Scene = {
  id: number;
  text: string;
  visualPrompt: string;
};

export type ScriptData = {
  title: string;
  content: string;
  scenes: Scene[];
};

export type CritiqueResult = {
  score: number;
  feedback: string;
};

export type GenerationStatus = 'idle' | 'scripting' | 'critique' | 'assets' | 'rendering' | 'complete';
export type VideoDurationOption = 'short' | 'medium' | 'large' | 'auto';

export type AIModel = string;
export type TTSModel = string;
export type VoiceOption = string;
export type ToneOption = string;
export type CaptionStyle = string;
export type AspectRatio = '9:16' | '16:9';

// --- LINHA MÁGICA (CORREÇÃO DE ERRO) ---
// Isso força o arquivo a ser reconhecido como um Módulo JavaScript real
export const TYPES_VERSION = "1.0";