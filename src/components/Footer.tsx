import React from 'react';
import { BookOpen, Github, Heart, Mail } from 'lucide-react';

export default function Footer({ setView }: { setView: (view: string) => void }) {
  return (
    <footer className="w-full bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-900 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('home')}>
              <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-sm">
                <BookOpen className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-lg bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">
                InterBlog
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
              An AI-assisted, high-performance publishing platform crafted with React, Express, and Tailwind CSS. Explore deep technical tutorials, UX studies, and system engineering.
            </p>
          </div>

          {/* Quick Nav */}
          <div>
            <h4 className="text-xs font-semibold tracking-wider text-slate-400 dark:text-slate-500 uppercase mb-4">
              Explore
            </h4>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <button onClick={() => setView('home')} className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Home Feed
                </button>
              </li>
              <li>
                <button onClick={() => setView('profile')} className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  My Profile
                </button>
              </li>
              <li>
                <button onClick={() => setView('post-editor')} className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Write Article
                </button>
              </li>
            </ul>
          </div>

          {/* Tech Spec */}
          <div>
            <h4 className="text-xs font-semibold tracking-wider text-slate-400 dark:text-slate-500 uppercase mb-4">
              Built With
            </h4>
            <ul className="space-y-2 text-sm text-slate-500 dark:text-slate-400 font-mono">
              <li>• React 19 + TypeScript</li>
              <li>• Node.js & Express</li>
              <li>• Tailwind CSS v4</li>
              <li>• Gemini AI Engine</li>
            </ul>
          </div>
        </div>

        <div className="h-px bg-slate-200 dark:bg-slate-900 my-8"></div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400 dark:text-slate-500">
          <p>© 2026 InterBlog. All rights reserved.</p>
          <p className="flex items-center gap-1.5 font-medium">
            Designed with <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> & Antigravity principles.
          </p>
        </div>
      </div>
    </footer>
  );
}
