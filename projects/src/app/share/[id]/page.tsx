"use client";

import { useParams, useRouter } from "next/navigation";
import { getCharacter } from "@/lib/characters";
import { Heart, Sparkles, MessageCircle } from "lucide-react";

export default function SharePage() {
  const params = useParams();
  const router = useRouter();
  const characterId = params.id as string;
  const character = getCharacter(characterId);

  if (!character) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-pink-50 to-white">
        <div className="text-center px-6">
          <p className="text-gray-500 mb-2">名片不存在或已过期</p>
          <button
            onClick={() => router.push("/")}
            className="text-pink-500 underline text-sm"
          >
            去看看有哪些男友
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pink-50 to-white flex flex-col items-center justify-center p-6">
      {/* Card */}
      <div
        className="rounded-3xl overflow-hidden shadow-xl w-full max-w-sm"
        style={{
          background: `linear-gradient(135deg, ${character.color}, ${character.color}cc)`,
        }}
      >
        <div className="p-8 text-center">
          {/* Avatar */}
          <div className="w-24 h-24 rounded-full overflow-hidden mx-auto mb-4 ring-4 ring-white/30 shadow-lg">
            <img
              src={character.avatarUrl}
              alt={character.name}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Name & Tags */}
          <h1 className="text-2xl font-bold text-white mb-2">
            {character.name}
          </h1>
          <div className="flex justify-center gap-2 mb-4">
            {character.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="text-xs px-3 py-1 rounded-full bg-white/20 text-white/90"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Description */}
          <p className="text-white/80 text-sm leading-relaxed mb-6">
            {character.description}
          </p>

          {/* Sample Dialogue */}
          <div className="bg-white/15 rounded-2xl p-4 mb-6 text-left">
            <p className="text-xs text-white/60 mb-2">💬 他会这样跟你说话</p>
            <p className="text-sm text-white/90 leading-relaxed whitespace-pre-line">
              {character.sampleDialogue}
            </p>
          </div>

          {/* CTA */}
          <button
            onClick={() => router.push(`/chat/${characterId}`)}
            className="w-full py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 bg-white text-gray-800 hover:bg-white/90 transition-all active:scale-[0.98] shadow-sm"
          >
            <MessageCircle className="w-4 h-4" />
            和 {character.name} 开始聊天
          </button>

          {/* Footer */}
          <div className="mt-4 flex items-center justify-center gap-1.5 text-white/50 text-xs">
            <Heart className="w-3 h-3 fill-white/50" />
            <span>闺蜜推荐的虚拟男友</span>
            <Sparkles className="w-3 h-3" />
          </div>
        </div>
      </div>

      {/* Bottom text */}
      <p className="mt-8 text-xs text-gray-400 text-center">
        点击上方按钮，无需注册即可体验
      </p>
    </div>
  );
}