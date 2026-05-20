"use client";

import { useParams, useRouter } from "next/navigation";
import { blogArticles } from "@/lib/blog";
import { ArrowLeft, Heart } from "lucide-react";
import Link from "next/link";

export default function ArticlePage() {
  const params = useParams();
  const router = useRouter();
  const article = blogArticles.find((a) => a.id === params.id);

  if (!article) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-400 mb-4">文章不存在或已删除</p>
          <Link
            href="/blog"
            className="text-pink-500 hover:text-pink-600 text-sm"
          >
            返回攻略列表
          </Link>
        </div>
      </div>
    );
  }

  // Parse markdown-style content into sections
  const lines = article.content.split("\n");
  const title = lines[0].replace(/^# /, "");
  const bodyLines = lines.slice(1);

  return (
    <div className="min-h-screen bg-gradient-to-b from-pink-50/50 to-white">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-gray-600" />
          </button>
          <span className="text-sm text-gray-400">恋爱攻略</span>
          <Heart className="w-4 h-4 text-pink-400 ml-auto" />
        </div>
      </header>

      {/* Article Content */}
      <article className="max-w-2xl mx-auto px-4 py-8">
        {/* Meta */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-3xl">{article.emoji}</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-800 mb-3 leading-tight">
          {title}
        </h1>
        <div className="flex items-center gap-3 text-sm text-gray-400 mb-8">
          <span>{article.date}</span>
          <span className="w-1 h-1 rounded-full bg-gray-300" />
          <span>{article.readTime}</span>
        </div>

        {/* Body */}
        <div className="prose prose-gray max-w-none">
          {bodyLines.map((line, i) => {
            if (line.startsWith("## ")) {
              return (
                <h2
                  key={i}
                  className="text-lg font-bold text-gray-800 mt-8 mb-3"
                >
                  {line.replace(/^## /, "")}
                </h2>
              );
            }
            if (line.startsWith("**") && line.endsWith("**")) {
              return (
                <p key={i} className="font-bold text-gray-700 my-3">
                  {line.replace(/\*\*/g, "")}
                </p>
              );
            }
            if (line.trim() === "") {
              return <div key={i} className="h-3" />;
            }
            return (
              <p key={i} className="text-gray-600 leading-relaxed mb-3 text-[15px]">
                {line}
              </p>
            );
          })}
        </div>

        {/* Footer */}
        <div className="mt-12 pt-6 border-t border-gray-100 text-center">
          <p className="text-sm text-gray-400 mb-4">
            希望这篇文章对你有帮助 💕
          </p>
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-pink-400 to-purple-400 text-white rounded-xl text-sm font-medium hover:opacity-90 transition-opacity"
          >
            查看更多攻略
          </Link>
        </div>
      </article>
    </div>
  );
}