"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { characters, getCharacter, formatTimestamp } from "@/lib/characters";
import { ChatMessage } from "@/lib/types";
import {
  ArrowLeft,
  Send,
  Volume2,
  Image,
  MoreHorizontal,
  Phone,
  Share2,
  Heart,
  Mic,
} from "lucide-react";

// 生成唯一ID
function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// localStorage 键
function getStorageKey(characterId: string): string {
  return `virtual-boyfriend-chat-${characterId}`;
}

export default function ChatPage() {
  const params = useParams();
  const router = useRouter();
  const characterId = params.id as string;
  const character = getCharacter(characterId);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessingAudio, setIsProcessingAudio] = useState(false);
  const [pendingVoice, setPendingVoice] = useState<{
    blob: Blob;
    url: string;
    duration: number;
  } | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const durationRef = useRef(0); // 用 ref 避免闭包陷阱

  // 从 localStorage 恢复消息
  useEffect(() => {
    if (!character) return;
    try {
      const saved = localStorage.getItem(getStorageKey(characterId));
      const greeting: ChatMessage = {
        id: genId(),
        role: "assistant",
        type: "text",
        content: `嗨，我是${character.name}。${character.tags.slice(0, 2).join("、")}，开始聊天吧 😊`,
        timestamp: Date.now() - 1000,
      };

      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessage[];
        setMessages(parsed);
      } else {
        setMessages([greeting]);
      }
    } catch {
      // ignore
    }
    setIsInitialized(true);
  }, [character, characterId]);

  // 自动滚动到底部
  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // 缓存消息到 localStorage
  useEffect(() => {
    if (isInitialized && messages.length > 0) {
      localStorage.setItem(
        getStorageKey(characterId),
        JSON.stringify(messages)
      );
    }
  }, [messages, isInitialized, characterId]);

  // 处理音频播放
  const playAudio = useCallback(
    (msgId: string, audioUrl: string) => {
      if (playingAudio === msgId) {
        audioRef.current?.pause();
        setPlayingAudio(null);
        return;
      }

      if (audioRef.current) {
        audioRef.current.pause();
      }

      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      setPlayingAudio(msgId);

      audio.addEventListener("ended", () => {
        setPlayingAudio(null);
      });

      audio.addEventListener("error", () => {
        setPlayingAudio(null);
      });

      audio.play().catch(() => {
        setPlayingAudio(null);
      });
    },
    [playingAudio]
  );

  // 发送消息
  const sendMessage = useCallback(
    async (text?: string) => {
      const messageText = text || input;
      if (!messageText.trim() || isLoading || !character) return;

      const userMsg: ChatMessage = {
        id: genId(),
        role: "user",
        type: "text",
        content: messageText.trim(),
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setIsLoading(true);

      try {
        // 添加一个占位 loading 消息
        const loadingId = genId();
        const loadingMsg: ChatMessage = {
          id: loadingId,
          role: "assistant",
          type: "text",
          content: "…",
          timestamp: Date.now() + 100,
        };
        setMessages((prev) => [...prev, loadingMsg]);

        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [...messages, userMsg],
            characterId,
          }),
        });

        if (!response.ok) {
          throw new Error("Chat API error");
        }

        const data = await response.json();

        // 移除 loading 消息
        setMessages((prev) => prev.filter((m) => m.id !== loadingId));

        // 添加男朋友回复
        const replyMsgs: ChatMessage[] = [];

        if (data.imageUrl) {
          // 先发照片
          replyMsgs.push({
            id: genId(),
            role: "assistant",
            type: "image",
            content: "发了一张照片",
            imageUrl: data.imageUrl,
            timestamp: Date.now() + 200,
          });
        }

        if (data.type === "voice") {
          if (data.audioUrl) {
            // 先显示语音加载中
            const loadingVoiceId = genId();
            setMessages((prev) => [
              ...prev,
              {
                id: loadingVoiceId,
                role: "assistant",
                type: "voice_loading",
                content: "语音加载中…",
                timestamp: Date.now() + 300,
              },
            ]);

            // 延迟一点点，让加载状态可见，然后替换为真实语音
            setTimeout(() => {
              setMessages((prev) => {
                const filtered = prev.filter(
                  (m) => m.id !== loadingVoiceId
                );
                return [
                  ...filtered,
                  {
                    id: genId(),
                    role: "assistant",
                    type: "voice",
                    content: data.content,
                    audioUrl: data.audioUrl,
                    timestamp: Date.now() + 400,
                  },
                ];
              });
            }, 800);
          } else {
            // 没有音频 URL 降级为文字
            replyMsgs.push({
              id: genId(),
              role: "assistant",
              type: "text",
              content: data.content,
              timestamp: Date.now() + 300,
            });
          }
        } else {
          replyMsgs.push({
            id: genId(),
            role: "assistant",
            type: "text",
            content: data.content,
            timestamp: Date.now() + 300,
          });
        }

        if (replyMsgs.length > 0) {
          setMessages((prev) => [...prev, ...replyMsgs]);
        }
      } catch (error) {
        console.error("Send message error:", error);
        // 移除 loading 消息并显示错误
        setMessages((prev) => {
          const filtered = prev.filter(
            (m) => m.content !== "…" || m.role !== "assistant"
          );
          return [
            ...filtered,
            {
              id: genId(),
              role: "assistant",
              type: "text",
              content: "抱歉，我现在有点忙，等下再回你哦 💕",
              timestamp: Date.now(),
            },
          ];
        });
      } finally {
        setIsLoading(false);
      }
    },
    [input, isLoading, character, messages, characterId]
  );

  // 长按文字转语音
  const convertToVoice = useCallback(
    async (msg: ChatMessage) => {
      if (msg.type !== "text" || msg.role !== "assistant" || !character) return;

      // 先标记为语音加载中
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id ? { ...m, type: "voice_loading" as const } : m
        )
      );

      try {
        const response = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: msg.content,
            characterId,
            speaker: character.ttsSpeaker,
          }),
        });

        if (!response.ok) throw new Error("TTS error");

        const data = await response.json();

        // 替换为语音消息
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msg.id
              ? {
                  ...m,
                  type: "voice" as const,
                  audioUrl: data.audioUri,
                }
              : m
          )
        );
      } catch {
        // 恢复为文字
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msg.id ? { ...m, type: "text" as const } : m
          )
        );
      }
    },
    [character, characterId]
  );

  // 语音输入 - 开始录音
  const startRecording = useCallback(async () => {
    try {
      // 清除之前未发送的预览
      if (pendingVoice) {
        URL.revokeObjectURL(pendingVoice.url);
        setPendingVoice(null);
      }

      audioChunksRef.current = [];
      setRecordingDuration(0);
      durationRef.current = 0;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // 检测支持的音频格式（移动端兼容）
      let selectedMime = "";
      if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
        selectedMime = "audio/webm;codecs=opus";
      } else if (MediaRecorder.isTypeSupported("audio/webm")) {
        selectedMime = "audio/webm";
      } else if (MediaRecorder.isTypeSupported("audio/mp4")) {
        selectedMime = "audio/mp4";
      }
      // iOS 可能什么都不支持，传空对象让浏览器自动选择
      const recorder = selectedMime
        ? new MediaRecorder(stream, { mimeType: selectedMime })
        : new MediaRecorder(stream);

      // 获取浏览器实际使用的格式（关键！iOS 自动选择后 recorder.mimeType 会返回真实格式）
      const actualMimeType = recorder.mimeType || selectedMime || "audio/mp4";

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }

        const blob = new Blob(audioChunksRef.current, { type: actualMimeType });
        const finalDuration = durationRef.current; // 从 ref 读取，避免闭包陷阱
        if (blob.size < 1000 || finalDuration < 1) {
          setRecordingDuration(0);
          return; // 太短的录音忽略
        }

        const url = URL.createObjectURL(blob);
        setPendingVoice({ blob, url, duration: finalDuration });
        setRecordingDuration(0);
      };

      recorder.start(1000); // 每秒收集数据，兼容 iOS
      mediaRecorderRef.current = recorder;
      setIsRecording(true);

      // 计时器 - 同时更新 state 和 ref
      recordingTimerRef.current = setInterval(() => {
        durationRef.current += 1;
        setRecordingDuration(durationRef.current);
      }, 1000);
    } catch (err) {
      // 麦克风权限被拒绝或设备不支持
      console.error("录音启动失败:", err);
      setIsRecording(false);
      alert("无法启动录音，请检查麦克风权限");
    }
  }, [pendingVoice]);

  // 停止录音
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }
    setIsRecording(false);
  }, []);

  // Blob 转 base64（兼容移动端，避免 FormData+Blob 在 iOS 不可靠）
  const blobToBase64 = useCallback((blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        resolve(result.split(",")[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }, []);

  // 转写语音为文字（使用 FileReader 兼容移动端）
  const transcribeAudio = useCallback(async (blob: Blob): Promise<string> => {
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(",")[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    const res = await fetch("/api/asr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ base64Data: base64 }),
    });
    if (!res.ok) throw new Error("ASR failed");
    const result = await res.json();
    return result.text || "";
  }, []);

  // 发送语音消息
  const sendVoiceMessage = useCallback(async () => {
    if (!pendingVoice || isLoading || !character) return;

    setIsProcessingAudio(true);
    try {
      // 将 blob 转 base64 上传（兼容移动端，FormData+Blob 在 iOS 不可靠）
      const base64 = await blobToBase64(pendingVoice.blob);
      const uploadRes = await fetch("/api/upload-audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          base64Data: base64,
          mimeType: pendingVoice.blob.type,
        }),
      });
      if (!uploadRes.ok) throw new Error("Upload failed");
      const { url } = await uploadRes.json();

      // ASR 语音转文字，让 LLM 能听懂
      let transcript = "";
      try {
        transcript = await transcribeAudio(pendingVoice.blob);
      } catch {
        console.warn("ASR 转写失败，使用占位文字");
      }

      // 创建语音消息（content 存转写后的文字，LLM 才能理解）
      const voiceMsg: ChatMessage = {
        id: genId(),
        role: "user",
        type: "voice",
        content: transcript || `[语音 ${pendingVoice.duration}秒]`,
        audioUrl: url,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, voiceMsg]);

      // 释放本地预览 URL
      URL.revokeObjectURL(pendingVoice.url);
      setPendingVoice(null);

      // 触发男朋友回复 - 传入转写后的文字
      setIsLoading(true);
      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [...messages, voiceMsg],
            characterId,
          }),
        });
        if (!response.ok) throw new Error("Chat API error");
        const data = await response.json();

        const replyMsgs: ChatMessage[] = [];
        if (data.imageUrl) {
          replyMsgs.push({
            id: genId(),
            role: "assistant",
            type: "image",
            content: "发了一张照片",
            imageUrl: data.imageUrl,
            timestamp: Date.now() + 200,
          });
        }
        if (data.type === "voice" && data.audioUrl) {
          const loadingVoiceId = genId();
          setMessages((prev) => [
            ...prev,
            {
              id: loadingVoiceId,
              role: "assistant",
              type: "voice_loading",
              content: "语音加载中…",
              timestamp: Date.now() + 300,
            },
          ]);
          setTimeout(() => {
            setMessages((prev) => {
              const filtered = prev.filter((m) => m.id !== loadingVoiceId);
              return [
                ...filtered,
                {
                  id: genId(),
                  role: "assistant",
                  type: "voice",
                  content: data.content,
                  audioUrl: data.audioUrl,
                  timestamp: Date.now() + 400,
                },
              ];
            });
          }, 800);
        } else {
          replyMsgs.push({
            id: genId(),
            role: "assistant",
            type: "text",
            content: data.content,
            timestamp: Date.now() + 300,
          });
        }
        if (replyMsgs.length > 0) {
          setMessages((prev) => [...prev, ...replyMsgs]);
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: genId(),
            role: "assistant",
            type: "text",
            content: "抱歉，我现在有点忙，等下再回你哦 💕",
            timestamp: Date.now(),
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    } catch {
      // 上传失败
    } finally {
      setIsProcessingAudio(false);
    }
  }, [pendingVoice, isLoading, character, messages, characterId]);

  // 语音转文字（发送前转换）
  const convertVoiceToText = useCallback(async () => {
    if (!pendingVoice) return;
    setIsProcessingAudio(true);
    try {
      const buffer = await pendingVoice.blob.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Data = btoa(binary);

      const response = await fetch("/api/asr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ base64Data }),
      });
      if (!response.ok) throw new Error("ASR error");
      const data = await response.json();
      if (data.text?.trim()) {
        setInput(data.text);
      }
      URL.revokeObjectURL(pendingVoice.url);
      setPendingVoice(null);
    } catch {
      // ASR 失败，保留语音
    } finally {
      setIsProcessingAudio(false);
    }
  }, [pendingVoice]);

  // 主动消息定时器
  useEffect(() => {
    if (!character || !isInitialized) return;

    // 模拟主动问候 - 在用户没有发送消息一段时间后
    const timer = setInterval(
      () => {
        // 只在用户离开一段时间后且没有loading时触发
        if (isLoading) return;

        const lastMsg = messages[messages.length - 1];
        if (lastMsg?.role === "assistant") return; // 如果最后一条是男朋友发的，不重复发

        // 有概率触发主动消息
        if (Math.random() > 0.3) return;

        const activeMessages = [
          "在想你呢，今天过得怎么样？",
          "在干嘛呢～有点想你了",
          "刚刚忙完，一闲下来就想找你聊天",
          "今天天气不错，要是能和你一起出去走走就好了",
          "你睡了吗？我还在想你",
          "突然想听听你的声音了",
          "我今天看到一家你可能会喜欢的店，改天带你去",
          "工作好累啊……但是想到你就又有动力了",
        ];

        const randomMsg =
          activeMessages[Math.floor(Math.random() * activeMessages.length)];

        const activeMsg: ChatMessage = {
          id: genId(),
          role: "assistant",
          type: "text",
          content: randomMsg,
          timestamp: Date.now(),
        };

        setMessages((prev) => [...prev, activeMsg]);
      },
      60000 + Math.random() * 120000
    ); // 60-180秒触发一次

    return () => clearInterval(timer);
  }, [character, isInitialized, isLoading, messages]);

  // 主动消息发送间隔（仅在用户回复后一段时间）
  useEffect(() => {
    if (!character || !isInitialized) return;

    const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUserMsg) return;

    const timeSinceLastUser = Date.now() - lastUserMsg.timestamp;
    if (timeSinceLastUser > 5 * 60 * 1000) return; // 超过5分钟，不触发

    // 模拟他偶尔在用户回复后再接一句
    const timeout = setTimeout(
      () => {
        if (isLoading) return;

        const lastMsg = messages[messages.length - 1];
        if (lastMsg?.role === "assistant") return;
        if (Math.random() > 0.4) return;

        const followUps = [
          "真的吗？那太好了！",
          "哈哈，我就知道你会这么说",
          "嗯嗯，我在听～",
          "你说得好有道理",
          "和你聊天真开心",
        ];

        const followUp: ChatMessage = {
          id: genId(),
          role: "assistant",
          type: "text",
          content: followUps[Math.floor(Math.random() * followUps.length)],
          timestamp: Date.now(),
        };

        setMessages((prev) => [...prev, followUp]);
      },
      5000 + Math.random() * 15000
    );

    return () => clearTimeout(timeout);
  }, [character, isInitialized, isLoading, messages]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!character) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-gray-500 mb-4">角色不存在</p>
          <button
            onClick={() => router.push("/")}
            className="text-pink-500 underline"
          >
            返回选择
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col max-w-2xl mx-auto bg-white relative">
      {/* Header */}
      <header
        className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 flex-shrink-0"
        style={{ backgroundColor: character.color + "08" }}
      >
        <button
          onClick={() => router.push("/")}
          className="p-1 -ml-1 rounded-full hover:bg-black/5 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>

        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div
            className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0"
            style={{ boxShadow: `0 0 0 2px ${character.color}30` }}
          >
            <img
              src={character.avatarUrl}
              alt={character.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h2 className="font-semibold text-gray-800 text-sm">
              {character.name}
            </h2>
            <p className="text-xs text-gray-400">
              {character.tags.join(" · ")}
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowShare(true)}
          className="p-2 rounded-full hover:bg-black/5 transition-colors"
          title="分享男友名片"
        >
          <Share2 className="w-5 h-5 text-gray-500" />
        </button>
      </header>

      {/* Chat Messages */}
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[#f5f5f5]"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[75%] ${
                msg.role === "user" ? "order-1" : "order-1"
              }`}
            >
              {/* 头像 - 对方 */}
              {msg.role === "assistant" && (
                <div className="flex items-start gap-2">
                  <div
                    className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 mt-0.5"
                    style={{ boxShadow: `0 0 0 1px ${character.color}20` }}
                  >
                    <img
                      src={character.avatarUrl}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    {/* 文字消息 */}
                    {msg.type === "text" && (
                      <div
                        className="rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed cursor-pointer select-none"
                        style={{
                          backgroundColor: "#fff",
                          color: "#333",
                          borderTopLeftRadius: "4px",
                        }}
                        onDoubleClick={() => convertToVoice(msg)}
                        title="双击转语音"
                      >
                        {msg.content}
                        {msg.content === "…" && (
                          <span className="inline-flex gap-0.5 ml-1">
                            <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
                            <span
                              className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                              style={{ animationDelay: "0.15s" }}
                            />
                            <span
                              className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
                              style={{ animationDelay: "0.3s" }}
                            />
                          </span>
                        )}
                      </div>
                    )}

                    {/* 语音消息 */}
                    {msg.type === "voice" && msg.audioUrl && (
                      <div
                        className="rounded-2xl px-4 py-3 flex items-center gap-2 cursor-pointer active:scale-95 transition-transform"
                        style={{
                          backgroundColor: "#fff",
                          borderTopLeftRadius: "4px",
                        }}
                        onClick={() => playAudio(msg.id, msg.audioUrl!)}
                      >
                        <Volume2
                          className={`w-5 h-5 ${
                            playingAudio === msg.id
                              ? "text-pink-500"
                              : "text-gray-600"
                          }`}
                        />
                        <span className="text-xs text-gray-500">
                          {playingAudio === msg.id ? "播放中…" : "点击播放"}
                        </span>
                        {/* 语音波纹动画 */}
                        <div className="flex items-end gap-0.5 h-4">
                          {[1, 2, 3, 2, 3, 1, 2].map((h, i) => (
                            <div
                              key={i}
                              className={`w-0.5 rounded-full transition-all ${
                                playingAudio === msg.id
                                  ? "bg-pink-400"
                                  : "bg-gray-300"
                              }`}
                              style={{
                                height: `${h * 4 + 4}px`,
                                animation:
                                  playingAudio === msg.id
                                    ? `voiceWave 0.8s ease-in-out ${i * 0.1}s infinite`
                                    : "none",
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 语音加载中 */}
                    {msg.type === "voice_loading" && (
                      <div
                        className="rounded-2xl px-4 py-3 flex items-center gap-2 bg-white"
                        style={{ borderTopLeftRadius: "4px" }}
                      >
                        <div className="w-5 h-5 border-2 border-pink-300 border-t-pink-500 rounded-full animate-spin" />
                        <span className="text-xs text-gray-400">语音加载中…</span>
                      </div>
                    )}

                    {/* 图片消息 */}
                    {msg.type === "image" && msg.imageUrl && (
                      <div
                        className="rounded-2xl overflow-hidden"
                        style={{ borderTopLeftRadius: "4px" }}
                      >
                        <img
                          src={msg.imageUrl}
                          alt="照片"
                          className="max-w-full h-auto object-cover rounded-2xl cursor-pointer hover:opacity-95 transition-opacity"
                          onClick={() => window.open(msg.imageUrl, "_blank")}
                        />
                        <p className="text-xs text-gray-400 mt-1">
                          对方发了一张照片
                        </p>
                      </div>
                    )}

                    {/* 时间戳 */}
                    <p className="text-[10px] text-gray-400 mt-1 ml-1">
                      {formatTimestamp(new Date(msg.timestamp))}
                    </p>
                  </div>
                </div>
              )}

              {/* 用户消息 */}
              {msg.role === "user" && (
                <div>
                  {/* 用户语音消息气泡 */}
                  {msg.type === "voice" && msg.audioUrl && (
                    <div
                      className="rounded-2xl px-4 py-3 flex items-center gap-2 cursor-pointer active:scale-95 transition-transform"
                      style={{
                        backgroundColor: character.color,
                        borderBottomRightRadius: "4px",
                      }}
                      onClick={() => playAudio(msg.id, msg.audioUrl!)}
                    >
                      <Volume2
                        className={`w-5 h-5 ${
                          playingAudio === msg.id ? "text-white" : "text-white/80"
                        }`}
                      />
                      <span className="text-xs text-white/80">
                        {playingAudio === msg.id ? "播放中…" : "点击播放"}
                      </span>
                      <div className="flex items-end gap-0.5 h-4">
                        {[1, 2, 3, 2, 3, 1, 2].map((h, i) => (
                          <div
                            key={i}
                            className={`w-0.5 rounded-full transition-all ${
                              playingAudio === msg.id
                                ? "bg-white"
                                : "bg-white/40"
                            }`}
                            style={{
                              height: `${h * 4 + 4}px`,
                              animation:
                                playingAudio === msg.id
                                  ? `voiceWave 0.8s ease-in-out ${i * 0.1}s infinite`
                                  : "none",
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                  {/* 用户文字消息 */}
                  {msg.type === "text" && (
                    <div
                      className="rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed"
                      style={{
                        backgroundColor: character.color,
                        color: "#fff",
                        borderBottomRightRadius: "4px",
                      }}
                    >
                      {msg.content}
                    </div>
                  )}
                  {msg.type === "image" && (
                    <div
                      className="rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed flex items-center gap-1.5"
                      style={{
                        backgroundColor: character.color,
                        color: "#fff",
                        borderBottomRightRadius: "4px",
                      }}
                    >
                      <Image className="w-4 h-4" />
                      <span>{msg.content}</span>
                    </div>
                  )}
                  <p className="text-[10px] text-gray-400 mt-1 text-right mr-1">
                    {formatTimestamp(new Date(msg.timestamp))}
                  </p>
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* 语音预览 */}
      {pendingVoice && (
        <div className="border-t border-gray-100 px-4 py-3 bg-gray-50 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex-1 flex items-center gap-2 bg-white rounded-full px-4 py-2.5 shadow-sm">
              <Volume2 className="w-5 h-5 text-pink-500" />
              <span className="text-sm text-gray-600 font-medium">
                {pendingVoice.duration}″
              </span>
              <div className="flex items-end gap-0.5 h-4">
                {[1, 2, 3, 4, 3, 2, 1].map((h, i) => (
                  <div
                    key={i}
                    className="w-0.5 bg-pink-400 rounded-full animate-pulse"
                    style={{
                      height: `${h * 3 + 6}px`,
                      animationDelay: `${i * 0.12}s`,
                      animationDuration: "1s",
                    }}
                  />
                ))}
              </div>
            </div>
            <button
              onClick={sendVoiceMessage}
              disabled={isProcessingAudio || isLoading}
              className="px-5 py-2.5 rounded-full text-white text-sm font-medium transition-all disabled:opacity-40 active:scale-95"
              style={{ backgroundColor: character.color }}
            >
              发送语音
            </button>
            <button
              onClick={convertVoiceToText}
              disabled={isProcessingAudio}
              className="px-3 py-2.5 rounded-full text-gray-500 text-sm border border-gray-200 bg-white transition-all disabled:opacity-40 active:scale-95 hover:bg-gray-50"
            >
              转文字
            </button>
            <button
              onClick={() => {
                URL.revokeObjectURL(pendingVoice.url);
                setPendingVoice(null);
              }}
              className="p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all"
            >
              <span className="text-lg leading-none">✕</span>
            </button>
          </div>
        </div>
      )}

      {/* Input Bar */}
      <div className="border-t border-gray-100 px-4 py-3 bg-white flex-shrink-0" style={{ paddingBottom: '80px' }}>
        <div className="flex items-center gap-2">
          {/* 语音输入按钮 */}
          <button
            onClick={() => {
              if (isRecording) {
                stopRecording();
              } else {
                startRecording();
              }
            }}
            disabled={isProcessingAudio || isLoading}
            className={`p-2.5 rounded-full transition-all disabled:opacity-40 disabled:cursor-not-allowed active:scale-90 ${
              isRecording
                ? "bg-red-500 animate-pulse"
                : "bg-pink-100 hover:bg-pink-200 border border-pink-200"
            }`}
            title="按住录音"
          >
            {isProcessingAudio ? (
              <span className="block w-5 h-5 rounded-full border-2 border-pink-400 border-t-transparent animate-spin" />
            ) : (
              <Mic className={`w-5 h-5 ${isRecording ? "text-white" : "text-pink-500"}`} />
            )}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`和${character.name}说点什么…`}
            disabled={isLoading}
            className="flex-1 bg-gray-100 rounded-full px-4 py-2.5 text-sm outline-none placeholder-gray-400 disabled:opacity-50"
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || isLoading}
            className="p-2.5 rounded-full transition-all disabled:opacity-40 disabled:cursor-not-allowed active:scale-90"
            style={{
              backgroundColor: input.trim() ? character.color : "#e5e7eb",
            }}
          >
            <Send className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>

      {/* Share Modal */}
      {showShare && (
        <div
          className="absolute inset-0 bg-black/50 z-50 flex items-center justify-center p-6"
          onClick={() => setShowShare(false)}
        >
          <div
            className="bg-white rounded-3xl p-6 w-full max-w-xs shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center mb-6">
              <h3 className="font-bold text-gray-800 text-lg mb-2">
                我的男友名片
              </h3>
              <p className="text-xs text-gray-400">
                分享给你的闺蜜们吧
              </p>
            </div>

            {/* Share Card */}
            <div
              className="rounded-2xl overflow-hidden mb-6"
              style={{
                background: `linear-gradient(135deg, ${character.color}, ${character.color}dd)`,
              }}
            >
              <div className="p-6 text-center">
                <div className="w-20 h-20 rounded-full overflow-hidden mx-auto mb-3 ring-4 ring-white/30">
                  <img
                    src={character.avatarUrl}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
                <h4 className="text-white font-bold text-lg mb-1">
                  {character.name}
                </h4>
                <p className="text-white/80 text-sm mb-3">
                  {character.tags.slice(0, 2).join(" · ")}
                </p>
                <p className="text-white/60 text-xs leading-relaxed">
                  {character.description}
                </p>
                <div className="mt-4 flex items-center justify-center gap-1 text-white/70 text-xs">
                  <Heart className="w-3 h-3 fill-white/70" />
                  <span>快来认识我的男朋友吧</span>
                  <Heart className="w-3 h-3 fill-white/70" />
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                // 复制链接
                const url = `${window.location.origin}/share/${characterId}`;
                navigator.clipboard.writeText(url).then(
                  () => {
                    alert("链接已复制，快去分享给闺蜜吧！");
                    setShowShare(false);
                  },
                  () => {
                    // 降级方案
                    const input = document.createElement("input");
                    input.value = url;
                    document.body.appendChild(input);
                    input.select();
                    document.execCommand("copy");
                    document.body.removeChild(input);
                    alert("链接已复制！");
                    setShowShare(false);
                  }
                );
              }}
              className="w-full py-3 rounded-xl text-sm font-medium text-white transition-all active:scale-95"
              style={{ backgroundColor: character.color }}
            >
              复制分享链接
            </button>
            <button
              onClick={() => setShowShare(false)}
              className="w-full py-2 mt-2 text-sm text-gray-400"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {/* Audio wave animation keyframes */}
      <style jsx>{`
        @keyframes voiceWave {
          0%,
          100% {
            transform: scaleY(0.5);
          }
          50% {
            transform: scaleY(1);
          }
        }
      `}</style>
    </div>
  );
}