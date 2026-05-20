"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { characters } from "@/lib/characters";
import { Heart, Sparkles, ChevronRight, BookHeart } from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showDetail, setShowDetail] = useState<string | null>(null);

  const handleStartChat = (id: string) => {
    router.push(`/chat/${id}`);
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="relative pt-12 pb-8 px-6 text-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-pink-200/30 via-purple-100/20 to-transparent pointer-events-none" />
        <div className="relative z-10">
          <div className="flex items-center justify-center gap-2 mb-3">
            <Heart className="w-6 h-6 text-pink-400 fill-pink-400" />
            <Sparkles className="w-5 h-5 text-purple-400" />
          </div>
          <h1 className="mb-3 bg-gradient-to-r from-rose-500 via-pink-400 to-purple-400 bg-clip-text font-serif text-4xl font-semibold tracking-[0.08em] text-transparent drop-shadow-sm">
            选择你的虚拟男友
          </h1>
          <p className="text-gray-500 text-sm max-w-xs mx-auto">
            每个角色都有独特的性格和陪伴方式
            <br />
            选一个你喜欢的，开始专属对话吧
          </p>
        </div>
      </header>

      {/* Character Grid */}
      <div className="px-4 pb-24 max-w-2xl mx-auto space-y-4">
        {characters.map((char) => (
          <div
            key={char.id}
            className={`relative overflow-hidden rounded-2xl transition-all duration-300 cursor-pointer
              ${
                showDetail === char.id
                  ? "ring-2 shadow-lg scale-[1.02]"
                  : "shadow-sm hover:shadow-md"
              }`}
            style={{
              "--tw-ring-color": showDetail === char.id ? char.color : "transparent",
            } as React.CSSProperties}
            onClick={() =>
              setShowDetail(showDetail === char.id ? null : char.id)
            }
          >
            {/* Card Background */}
            <div
              className="absolute inset-0 opacity-5"
              style={{ backgroundColor: char.color }}
            />

            <div className="relative p-4 bg-white/80 backdrop-blur-sm">
              <div className="flex items-center gap-4">
                {/* Avatar */}
                <div
                  className="w-20 h-20 rounded-2xl overflow-hidden flex-shrink-0"
                  style={{ boxShadow: `0 0 0 2px ${char.color}30` }}
                >
                  <img
                    src={char.avatarUrl}
                    alt={char.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-bold text-gray-800">
                      {char.name}
                    </h3>
                    <ChevronRight
                      className={`w-4 h-4 text-gray-400 transition-transform ${
                        showDetail === char.id ? "rotate-90" : ""
                      }`}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-1.5">
                    {char.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: char.color + "15",
                          color: char.color,
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <p className="text-sm text-gray-500 line-clamp-1">
                    {char.description}
                  </p>
                </div>
              </div>

              {/* Expanded Detail */}
              {showDetail === char.id && (
                <div className="mt-4 pt-4 border-t border-gray-100 animate-in slide-in-from-top-2 duration-200">
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      💬 他会这样跟你说话
                    </h4>
                    <div className="bg-gray-50 rounded-xl p-3 text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                      {char.sampleDialogue}
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStartChat(char.id);
                    }}
                    className="w-full py-3 rounded-xl text-white font-medium text-sm transition-all active:scale-[0.98]"
                    style={{ backgroundColor: char.color }}
                  >
                    和 {char.name} 开始聊天
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Blog Entry */}
        <div className="pt-4">
          <button
            onClick={() => router.push("/blog")}
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-pink-50 to-purple-50 border border-pink-100 hover:border-pink-200 hover:shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 group"
          >
            <BookHeart className="w-5 h-5 text-pink-400 group-hover:scale-110 transition-transform" />
            <span className="text-sm font-medium text-gray-700">
              恋爱攻略
            </span>
            <span className="text-xs text-gray-400">
              虚拟男友的小课堂
            </span>
            <ChevronRight className="w-4 h-4 text-gray-400 ml-1" />
          </button>
        </div>
      </div>
    </div>
  );
}