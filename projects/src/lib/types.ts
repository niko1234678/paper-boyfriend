// 虚拟男友类型定义

export interface Character {
  id: string;
  name: string;
  tags: string[];
  description: string;
  sampleDialogue: string;
  avatarUrl: string;
  referenceImageUrl: string; // 用于图片生成的参考图
  ttsSpeaker: string; // TTS 音色
  color: string; // 主题色
  systemPrompt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  type: "text" | "voice" | "image" | "voice_loading";
  content: string;
  audioUrl?: string;
  imageUrl?: string;
  timestamp: number;
}

export interface LLMResponse {
  type: "text" | "voice" | "image";
  content: string;
  reason?: string; // LLM 思考过程
}

export interface CharacterShareData {
  id: string;
  name: string;
  description: string;
  avatarUrl: string;
  color: string;
}