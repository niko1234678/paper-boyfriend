"use client";

import Link from "next/link";
import { blogArticles } from "@/lib/blog";
import { ArrowLeft, BookOpen } from "lucide-react";

export default function BlogPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-pink-50/50 to-white">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link
            href="/"
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-gray-600" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-gray-800">恋爱攻略</h1>
            <p className="text-xs text-gray-400">虚拟男友的恋爱小课堂</p>
          </div>
          <BookOpen className="w-5 h-5 text-pink-400 ml-auto" />
        </div>
      </header>

      {/* Article List */}
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        {blogArticles.map((article, index) => (
          <Link key={article.id} href={`/blog/${article.id}`}>
            <div className="group bg-white rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300 border border-gray-50 hover:border-pink-100 active:scale-[0.99]">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-100 to-purple-100 flex items-center justify-center text-2xl flex-shrink-0 group-hover:scale-110 transition-transform">
                  {article.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-base font-bold text-gray-800 mb-1.5 group-hover:text-pink-500 transition-colors line-clamp-1">
                    {article.title}
                  </h2>
                  <p className="text-sm text-gray-500 leading-relaxed line-clamp-2 mb-3">
                    {article.summary}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-gray-400">
                    <span>{article.date}</span>
                    <span className="w-1 h-1 rounded-full bg-gray-300" />
                    <span>{article.readTime}</span>
                  </div>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Footer */}
      <div className="max-w-2xl mx-auto px-4 pb-8 text-center">
        <p className="text-xs text-gray-300">
          更多恋爱攻略持续更新中 ✨
        </p>
      </div>
    </div>
  );
}