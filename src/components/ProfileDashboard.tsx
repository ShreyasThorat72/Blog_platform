import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from './Toast';
import {
  User as UserIcon,
  BookOpen,
  Bookmark,
  Edit2,
  Trash2,
  Check,
  X,
  FileText,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { Post } from '../types';

interface ProfileDashboardProps {
  token: string | null;
  setView: (view: string, extra?: any) => void;
  onEditPost: (id: string) => void;
  categories: any[];
}

const AVATARS_OPTIONS = [
  { name: 'Alex', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop' },
  { name: 'Jordan', url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&auto=format&fit=crop' },
  { name: 'Taylor', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop' },
  { name: 'Morgan', url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop' },
  { name: 'Casey', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=Casey' },
];

export default function ProfileDashboard({
  token,
  setView,
  onEditPost,
  categories,
}: ProfileDashboardProps) {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'posts' | 'bookmarks'>('posts');
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [bookmarkedPosts, setBookmarkedPosts] = useState<Post[]>([]);
  const [loadingContent, setLoadingContent] = useState(false);

  // Profile Edit fields
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [submittingProfile, setSubmittingProfile] = useState(false);

  // Initialize fields
  useEffect(() => {
    if (user) {
      setEditName(user.name);
      setEditBio(user.bio || '');
      setEditAvatar(user.avatar || '');
    }
  }, [user]);

  // Load posts and bookmarks
  const fetchData = async () => {
    try {
      setLoadingContent(true);
      const res = await fetch('/api/posts?limit=100');
      if (res.ok) {
        const data = await res.json();
        const allPosts: Post[] = data.posts;

        if (user) {
          // Filter authored
          setMyPosts(allPosts.filter((p) => p.authorId === user.id));
          // Filter bookmarked
          setBookmarkedPosts(allPosts.filter((p) => user.bookmarks.includes(p.id)));
        }
      }
    } catch (e) {
      console.error('Failed to load profile listings', e);
    } finally {
      setLoadingContent(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user?.bookmarks, user?.id]);

  // Submit Profile edits
  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      toast('Name is required', 'error');
      return;
    }

    try {
      setSubmittingProfile(true);
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: editName,
          bio: editBio,
          avatar: editAvatar,
        }),
      });

      if (res.ok) {
        const updatedUserData = await res.json();
        updateUser(updatedUserData);
        toast('Profile updated successfully', 'success');
        setIsEditingProfile(false);
      } else {
        const errorData = await res.json();
        toast(errorData.error || 'Failed to update credentials', 'error');
      }
    } catch (e) {
      toast('Network error updating profile', 'error');
    } finally {
      setSubmittingProfile(false);
    }
  };

  // Delete own post from profile listings
  const handleDeletePost = async (id: string) => {
    if (!window.confirm('Are you strictly sure you want to permanently delete this article on the platform?')) return;

    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        toast('Post removed successfully', 'success');
        fetchData();
      } else {
        toast('Failed to remove post', 'error');
      }
    } catch (e) {
      toast('Network error deleting post', 'error');
    }
  };

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <UserIcon className="w-12 h-12 text-slate-300 mx-auto mb-2" />
        <h3 className="font-sans font-extrabold text-lg text-slate-700 dark:text-slate-300">Access Restricted</h3>
        <p className="text-sm text-slate-500 max-w-sm mx-auto">Please identify yourself or register an active account using the top navigation header.</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Profile summary card element */}
      <div className="p-6 sm:p-8 rounded-3xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 shadow-md relative overflow-hidden transition-colors">
        <div className="absolute top-0 right-0 p-4">
          {!isEditingProfile ? (
            <button
              onClick={() => setIsEditingProfile(true)}
              className="px-4 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 hover:border-indigo-600 dark:hover:border-indigo-500 text-slate-600 dark:text-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" />
              Edit Profile
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => setIsEditingProfile(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-500 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveProfile}
                disabled={submittingProfile}
                className="px-4 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1 hover:bg-indigo-500 transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Save Profile
              </button>
            </div>
          )}
        </div>

        {isEditingProfile ? (
          /* Profile Editorial form */
          <div className="space-y-6">
            <h3 className="text-sm font-bold text-indigo-700 uppercase tracking-widest pl-0.5">Edit Personal Bio</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Profile Inputs */}
              <div className="md:col-span-2 space-y-4">
                <div className="space-y-1">
                  <span className="text-xs font-extrabold text-slate-500">Name</span>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-extrabold text-slate-500">Professional Bio</span>
                  <textarea
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    rows={3}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Avatar options */}
              <div className="space-y-3">
                <span className="text-xs font-extrabold text-slate-500">Select Profile Avatar</span>
                <div className="grid grid-cols-5 gap-2">
                  {AVATARS_OPTIONS.map((opt) => (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => setEditAvatar(opt.url)}
                      className={`relative aspect-square rounded-full overflow-hidden border-2 transition-transform hover:scale-105 ${
                        editAvatar === opt.url ? 'border-indigo-600 scale-102 ring-2 ring-indigo-50/50' : 'border-transparent'
                      }`}
                    >
                      <img src={opt.url} alt={opt.name} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 pl-0.5">Or Paste custom CDN image URL:</span>
                  <input
                    type="url"
                    value={editAvatar}
                    onChange={(e) => setEditAvatar(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full text-xs p-2 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Profile Presentation Board */
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden shrink-0 border-2 border-indigo-100 dark:border-indigo-900 shadow-sm relative bg-slate-100">
              <img
                src={user.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`}
                alt={user.name}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="text-center sm:text-left space-y-2 max-w-md">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h2 className="font-sans font-extrabold text-xl sm:text-2xl text-slate-900 dark:text-slate-100">{user.name}</h2>
                <span className="px-2.5 py-0.5 text-[10px] uppercase tracking-wider font-extrabold rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/30">
                  {user.role}
                </span>
              </div>
              <p className="text-sm font-sans text-slate-500 dark:text-slate-400 leading-relaxed">
                {user.bio || 'This editor is ready to compose high impact system tutorials and articles. Update your profile bio above anytime!'}
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs font-mono text-slate-400 mt-2">
                <span>Joined {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
                <span>•</span>
                <span>{myPosts.length} Articles written</span>
                <span>•</span>
                <span>{user.bookmarks.length} saved reading lists</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Authored vs Bookmarks tab grid */}
      <div className="space-y-6">
        <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-900 pb-4">
          <button
            onClick={() => setActiveTab('posts')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'posts'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            My Published Articles ({myPosts.length})
          </button>

          <button
            onClick={() => setActiveTab('bookmarks')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'bookmarks'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            My Bookmarked Reads ({bookmarkedPosts.length})
          </button>
        </div>

        {loadingContent ? (
          <div className="py-20 text-center animate-pulse space-y-3">
            <div className="w-8 h-8 rounded-full border-4 border-slate-300 border-t-transparent animate-spin mx-auto"></div>
            <p className="text-slate-400 text-xs font-sans">Refreshing directory...</p>
          </div>
        ) : activeTab === 'posts' ? (
          /* Authored posts listing */
          myPosts.length === 0 ? (
            <div className="text-center py-16 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800">
              <FileText className="w-10 h-10 text-slate-350 mx-auto mb-3" />
              <h4 className="font-sans font-bold text-slate-700 dark:text-slate-350 text-sm">No Published Articles</h4>
              <p className="text-xs text-slate-450 mt-1 max-w-sm mx-auto">Write your first post to share with structural platform members.</p>
              <button
                onClick={() => setView('post-editor')}
                className="mt-4 px-4.5 py-2 text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-500 transition-colors rounded-xl cursor-pointer"
              >
                Draft First Post
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
              {myPosts.map((post) => (
                <div
                  key={post.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-900 hover:border-slate-200 dark:hover:border-slate-800 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border border-slate-100 dark:border-slate-800">
                        {post.category}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>

                    <h3
                      onClick={() => setView('post-details', { slug: post.slug })}
                      className="font-sans font-extrabold text-base text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors leading-snug line-clamp-1"
                    >
                      {post.title}
                    </h3>
                    <p className="text-xs text-slate-550 dark:text-slate-400 font-sans line-clamp-2 leading-relaxed">
                      {post.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-50 dark:border-slate-900/60 pt-3.5 mt-4">
                    <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                      <span>{post.viewsCount} reads</span>
                      <span>•</span>
                      <span>{post.likesCount} likes</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onEditPost(post.id)}
                        className="p-1.5 rounded-lg border text-xs font-semibold hover:border-indigo-600 hover:text-indigo-600 cursor-pointer transition-colors"
                        title="Edit Article"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeletePost(post.id)}
                        className="p-1.5 rounded-lg border hover:border-rose-600 hover:text-rose-600 cursor-pointer transition-colors"
                        title="Prune Article"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          /* Bookmarked reads */
          bookmarkedPosts.length === 0 ? (
            <div className="text-center py-16 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800">
              <Bookmark className="w-10 h-10 text-slate-350 mx-auto mb-3" />
              <h4 className="font-sans font-bold text-slate-700 dark:text-slate-350 text-sm">No Saved Articles</h4>
              <p className="text-xs text-slate-450 mt-1 max-w-sm mx-auto">Click the bookmark badge inside post readers to compose your reading catalog list.</p>
              <button
                onClick={() => setView('home')}
                className="mt-4 px-4.5 py-2 text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-505 transition-colors rounded-xl cursor-pointer"
              >
                Explore Blog List
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
              {bookmarkedPosts.map((post) => (
                <div
                  key={post.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-900 hover:border-slate-200 dark:hover:border-slate-800 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400">
                      {post.category}
                    </span>
                    <h3
                      onClick={() => setView('post-details', { slug: post.slug })}
                      className="font-sans font-extrabold text-base text-slate-950 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors leading-snug line-clamp-1"
                    >
                      {post.title}
                    </h3>
                    <p className="text-xs text-slate-400 font-sans line-clamp-1">
                      By {post.authorName} • {new Date(post.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-50 dark:border-slate-900/60 pt-3.5 mt-4">
                    <button
                      onClick={() => setView('post-details', { slug: post.slug })}
                      className="text-xs font-bold text-indigo-600 flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      Read Now
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
