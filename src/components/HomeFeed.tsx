import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Search, Heart, Eye, ArrowRight, BookOpen, Clock, Tag } from 'lucide-react';
import { Post, Category } from '../types';

interface HomeFeedProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
  posts: Post[];
  categories: Category[];
  totalPosts: number;
  currentPage: number;
  totalPages: number;
  setCurrentPage: (page: number) => void;
  loading: boolean;
  onPostClick: (slug: string) => void;
}

// Map categories to beautiful badges
export function getCategoryStyles(categoryText: string) {
  const norm = categoryText.toLowerCase();
  if (norm.includes('tech')) return 'bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300 border-sky-100 dark:border-sky-900/30';
  if (norm.includes('design')) return 'bg-pink-50 dark:bg-pink-950/30 text-pink-700 dark:text-pink-300 border-pink-100 dark:border-pink-900/30';
  if (norm.includes('ai') || norm.includes('future')) return 'bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 border-purple-100 dark:border-purple-900/30';
  if (norm.includes('engineering') || norm.includes('code')) return 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 border-indigo-100 dark:border-indigo-900/30';
  if (norm.includes('product')) return 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-100 dark:border-emerald-900/30';
  return 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800';
}

export default function HomeFeed({
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  posts,
  categories,
  totalPosts,
  currentPage,
  totalPages,
  setCurrentPage,
  loading,
  onPostClick,
}: HomeFeedProps) {
  const [selectedTag, setSelectedTag] = useState<string>('');

  // Extract unique popular tags from active posts for a nice side tags list
  const popularTags = Array.from(new Set(posts.flatMap((p) => p.tags))).slice(0, 8);

  const clearFilters = () => {
    setSelectedCategory('');
    setSearchQuery('');
    setSelectedTag('');
    setCurrentPage(1);
  };

  const hasActiveFilters = selectedCategory || searchQuery || selectedTag;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Hero Banner Component */}
      <div className="relative mb-12 rounded-3xl overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 text-white p-8 sm:p-12 md:p-16 shadow-xl border border-slate-800/40">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(99,102,241,0.15),transparent_60%)]"></div>
        <div className="relative z-10 max-w-2xl space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              ⚡ Curated Engineering Insights
            </span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight font-sans leading-tight"
          >
            A Platform for High Flow Architecture
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-base sm:text-lg text-slate-300 font-sans"
          >
            Deep dive into technical software components, user experience visual models, and automated engineering agent processes.
          </motion.p>
        </div>
      </div>

      {/* Category Tab List Row */}
      <div className="mb-10 flex flex-wrap items-center gap-2 border-b border-slate-100 dark:border-slate-900 pb-5">
        <button
          onClick={() => {
            setSelectedCategory('');
            setCurrentPage(1);
          }}
          className={`px-4 py-2 text-sm font-semibold rounded-xl border transition-all cursor-pointer ${
            selectedCategory === ''
              ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950 dark:border-white shadow-sm'
              : 'bg-white text-slate-600 border-slate-200 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'
          }`}
        >
          All Articles
        </button>

        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => {
              setSelectedCategory(cat.name);
              setCurrentPage(1);
            }}
            className={`px-4 py-2 text-sm font-semibold rounded-xl border transition-all cursor-pointer ${
              selectedCategory === cat.name
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950 dark:border-white shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Main Grid View */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Posts feed */}
        <div className="lg:col-span-3 space-y-8">
          {loading ? (
            <div className="space-y-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="animate-pulse flex flex-col sm:flex-row gap-6 p-6 rounded-3xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-900">
                  <div className="w-full sm:w-1/3 aspect-[4/3] bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
                  <div className="flex-1 space-y-4 py-2">
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/4"></div>
                    <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-3/4"></div>
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-full"></div>
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-5/6"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-16 px-4 rounded-3xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-900">
              <BookOpen className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
              <h3 className="font-sans font-bold text-lg text-slate-800 dark:text-slate-200">No Articles Found</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                No results match your search or filter configuration. Try a different keyword or category tab.
              </p>
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="mt-5 inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {posts.map((post) => (
                <motion.article
                  key={post.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="group flex flex-col md:flex-row gap-6 p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-900 hover:shadow-xl dark:hover:border-slate-800 transition-all cursor-pointer"
                  onClick={() => onPostClick(post.slug)}
                >
                  {/* Article Thumbnail */}
                  <div className="md:w-1/3 aspect-video md:aspect-[4/3] rounded-2xl overflow-hidden relative bg-slate-100 dark:bg-slate-900 shrink-0">
                    <img
                      src={post.featuredImage}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  {/* Article Meta / Text */}
                  <div className="flex-1 flex flex-col justify-between py-1">
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getCategoryStyles(post.category)}`}>
                          {post.category}
                        </span>
                        <span className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
                          <Clock className="w-3.5 h-3.5" />
                          {new Date(post.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>

                      <h2 className="font-sans font-extrabold text-lg sm:text-xl text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors leading-snug">
                        {post.title}
                      </h2>

                      <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-sans line-clamp-2">
                        {post.summary}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-50 dark:border-slate-900/60 pt-4 mt-4">
                      {/* Author */}
                      <div className="flex items-center gap-2.5">
                        <img
                          src={post.authorAvatar || `https://api.dicebear.com/7.x/initials/svg?seed=${post.authorName}`}
                          alt={post.authorName}
                          className="w-7.5 h-7.5 rounded-full object-cover border border-slate-100 dark:border-slate-800"
                          referrerPolicy="no-referrer"
                        />
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {post.authorName}
                        </span>
                      </div>

                      {/* Stats */}
                      <div className="flex items-center gap-3 text-slate-400 text-xs">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" />
                          {post.viewsCount}
                        </span>
                        <span className="flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                          {post.likesCount}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {!loading && totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 pt-6">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
                className="px-4 py-2 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
              >
                Previous
              </button>
              <div className="hidden sm:flex gap-1.5">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                  <button
                    key={pg}
                    onClick={() => setCurrentPage(pg)}
                    className={`w-9.5 h-9.5 flex items-center justify-center text-sm font-bold rounded-xl border transition-all cursor-pointer ${
                      currentPage === pg
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white border-slate-200 text-slate-600 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'
                    }`}
                  >
                    {pg}
                  </button>
                ))}
              </div>
              <span className="sm:hidden text-xs text-slate-550 dark:text-slate-400 font-medium font-sans">
                Page {currentPage} of {totalPages}
              </span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
                className="px-4 py-2 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* Home Widget Board (Side Panel) */}
        <div className="space-y-8">
          {/* Active Filters Display */}
          {hasActiveFilters && (
            <div className="p-5 rounded-3xl border border-indigo-100 dark:border-indigo-900/30 bg-indigo-50/40 dark:bg-indigo-950/20">
              <div className="flex items-center justify-between mb-3.5">
                <span className="text-xs font-bold text-indigo-800 dark:text-indigo-400 font-sans uppercase">Active Filter</span>
                <button
                  onClick={clearFilters}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 underline"
                >
                  Clear All
                </button>
              </div>
              <div className="space-y-1.5">
                {selectedCategory && (
                  <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 font-sans">
                    Category: <span className="font-bold text-slate-800 dark:text-slate-200">{selectedCategory}</span>
                  </div>
                )}
                {searchQuery && (
                  <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 font-sans">
                    Search: <span className="font-bold text-slate-800 dark:text-slate-200">"{searchQuery}"</span>
                  </div>
                )}
                {selectedTag && (
                  <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 font-sans">
                    Tag: <span className="font-bold text-slate-800 dark:text-slate-200">#{selectedTag}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tag Cloud */}
          <div className="p-6 rounded-3xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <Tag className="w-4 h-4 text-indigo-500" />
              <h3 className="font-sans font-extrabold text-sm text-slate-800 dark:text-slate-200">Popular Tags</h3>
            </div>
            {popularTags.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-slate-500">No active tags inside database feed yet.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {popularTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => {
                      setSelectedTag(tag === selectedTag ? '' : tag);
                      setSelectedCategory('');
                      setSearchQuery(tag);
                      setCurrentPage(1);
                    }}
                    className={`px-2.5 py-1 text-xs rounded-lg border font-mono transition-colors cursor-pointer ${
                      selectedTag === tag || searchQuery === tag
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 border-slate-100 text-slate-600 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* AI Helper Teaser Widget */}
          <div className="p-6 rounded-3xl border border-indigo-100 dark:border-indigo-950 bg-gradient-to-br from-indigo-50/50 via-white to-white dark:from-indigo-950/10 dark:via-slate-950 dark:to-slate-950 space-y-4 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 p-1.5 bg-indigo-500 text-white text-[9px] font-bold uppercase tracking-wider rounded-bl-xl shadow-sm">
              AI Built-in
            </div>
            <div className="space-y-2">
              <h3 className="font-sans font-extrabold text-sm text-slate-800 dark:text-slate-200">Smart AI Writing Drafts</h3>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 font-sans">
                Our platform embeds seamless server-side <strong>Gemini 3.5 Flash</strong> interfaces. Registered authors can automatically outline, write, and tag documents instantly.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
