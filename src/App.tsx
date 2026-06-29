/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider, useToast } from './components/Toast';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomeFeed from './components/HomeFeed';
import PostDetails from './components/PostDetails';
import PostEditor from './components/PostEditor';
import ProfileDashboard from './components/ProfileDashboard';
import AdminConsole from './components/AdminConsole';
import AuthModal from './components/AuthModal';
import { Post, Category } from './types';

function MainAppContent() {
  const { token, user, loading: authLoading } = useAuth();
  const { toast } = useToast();

  // Navigation state management mimicking router routing
  const [view, setView] = useState<string>('home');
  const [activeSlug, setActiveSlug] = useState<string>('');
  const [activeEditId, setActiveEditId] = useState<string | null>(null);

  // Search & filter state indicators
  const [searchQuery, setSearchQuery] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  // Data rosters
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalPosts, setTotalPosts] = useState(0);

  // Pagination markers
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const postsPerPage = 6;

  // Visual Loaders
  const [postsLoading, setPostsLoading] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  // Load Categories on mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch('/api/categories');
        if (res.ok) {
          const data = await res.json();
          setCategories(data);
        }
      } catch (err) {
        console.error('Failed to load categories list from database', err);
      }
    };
    fetchCategories();
  }, []);

  // Fetch paginated posts whenever filters or pages change
  const fetchPostsList = async () => {
    try {
      setPostsLoading(true);
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: String(postsPerPage),
      });

      if (submittedSearch) params.append('search', submittedSearch);
      if (selectedCategory) params.append('category', selectedCategory);

      const res = await fetch(`/api/posts?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts);
        setTotalPosts(data.totalPosts);
        setTotalPages(data.totalPages);
      }
    } catch (err) {
      toast('Failed to load blogging feed', 'error');
    } finally {
      setPostsLoading(false);
    }
  };

  useEffect(() => {
    fetchPostsList();
  }, [currentPage, selectedCategory, submittedSearch]);

  const handleSearchSubmit = () => {
    setSubmittedSearch(searchQuery);
    setCurrentPage(1);
    setView('home');
  };

  // Safe navigation director
  const handleSetView = (newView: string, extra?: any) => {
    setView(newView);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (newView === 'post-details' && extra?.slug) {
      setActiveSlug(extra.slug);
    }
    if (newView === 'post-editor') {
      setActiveEditId(extra?.id || null);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="space-y-4 text-center">
          <div className="animate-spin inline-block w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full"></div>
          <p className="font-mono text-xs text-slate-400">Restoring auth credentials...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300">
      <Navbar
        currentView={view}
        setView={handleSetView}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        openLoginModal={() => setLoginModalOpen(true)}
      />

      {/* Main viewport transitions */}
      <main className="grow">
        {view === 'home' && (
          <HomeFeed
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            posts={posts}
            categories={categories}
            totalPosts={totalPosts}
            currentPage={currentPage}
            totalPages={totalPages}
            setCurrentPage={setCurrentPage}
            loading={postsLoading}
            onPostClick={(slug) => handleSetView('post-details', { slug })}
          />
        )}

        {view === 'post-details' && (
          <PostDetails
            postSlug={activeSlug}
            onBack={() => {
              handleSetView('home');
              fetchPostsList();
            }}
            onEditPost={(id) => handleSetView('post-editor', { id })}
            token={token}
            openLoginModal={() => setLoginModalOpen(true)}
          />
        )}

        {view === 'post-editor' && (
          <PostEditor
            postIdToEdit={activeEditId}
            token={token}
            onPostPublished={(slug) => {
              handleSetView('post-details', { slug });
              fetchPostsList();
            }}
            onCancel={() => handleSetView('home')}
            categories={categories}
          />
        )}

        {view === 'profile' && (
          <ProfileDashboard
            token={token}
            setView={handleSetView}
            onEditPost={(id) => handleSetView('post-editor', { id })}
            categories={categories}
          />
        )}

        {view === 'admin-dashboard' && (
          <AdminConsole
            token={token}
            setView={handleSetView}
          />
        )}
      </main>

      <Footer setView={handleSetView} />

      {/* Popups overlay */}
      <AuthModal isOpen={loginModalOpen} onClose={() => setLoginModalOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <MainAppContent />
      </ToastProvider>
    </AuthProvider>
  );
}
