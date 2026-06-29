import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from './Toast';
import {
  BarChart as BarChartIcon,
  Shield,
  FileText,
  MessageSquare,
  Users,
  Eye,
  Trash2,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Post, Comment, User, AppStats } from '../types';

interface AdminConsoleProps {
  token: string | null;
  setView: (view: string, extra?: any) => void;
}

export default function AdminConsole({ token, setView }: AdminConsoleProps) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [activeSubTab, setActiveSubTab] = useState<'stats' | 'users' | 'posts' | 'comments'>('stats');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<AppStats | null>(null);

  // Administrative moderate rosters
  const [usersList, setUsersList] = useState<User[]>([]);
  const [postsList, setPostsList] = useState<Post[]>([]);
  const [commentsList, setCommentsList] = useState<Comment[]>([]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/stats', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (e) {
      console.error('Failed to query admin telemetry', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUsersList(data);
      }
    } catch (e) {
      console.error('Failed to query users roster', e);
    }
  };

  const fetchPosts = async () => {
    try {
      const res = await fetch('/api/posts?limit=500');
      if (res.ok) {
        const data = await res.json();
        setPostsList(data.posts);
      }
    } catch (e) {
      console.error('Failed to query posts masterlist', e);
    }
  };

  const fetchComments = async () => {
    // Collect comments across all posts. In a mock JSON DB we can query an endpoints or simulate it.
    // Let's bundle target comments easily.
    try {
      const res = await fetch('/api/posts?limit=500');
      if (res.ok) {
        const data = await res.json();
        const posts: Post[] = data.posts;
        const allCommentsPromises = posts.map(p => fetch(`/api/comments/${p.id}`).then(r => r.json()));
        const results = await Promise.all(allCommentsPromises);
        const unified = results.flat() as Comment[];
        setCommentsList(unified);
      }
    } catch (e) {
      console.error('Error fetching admin comment logs', e);
    }
  };

  // Synchronize rosters based on selected tab
  useEffect(() => {
    if (activeSubTab === 'stats') {
      fetchStats();
    } else if (activeSubTab === 'users') {
      fetchUsers();
    } else if (activeSubTab === 'posts') {
      fetchPosts();
    } else if (activeSubTab === 'comments') {
      fetchComments();
    }
  }, [activeSubTab]);

  // Actions
  const handlePruneUser = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"? This will lock out their credentials immediately.`)) return;

    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        toast(`Account for ${name} purged successfully`, 'success');
        fetchUsers();
      } else {
        const data = await res.json();
        toast(data.error || 'Access restricted', 'error');
      }
    } catch (e) {
      toast('Operation failed', 'error');
    }
  };

  const handlePrunePost = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete post "${title}"?`)) return;

    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        toast('Article removed', 'success');
        fetchPosts();
      } else {
        toast('Pruning aborted', 'error');
      }
    } catch (e) {
      toast('Action failure', 'error');
    }
  };

  const handlePruneComment = async (id: string) => {
    if (!window.confirm('Delete this inappropriate comment node? Sub-replies will also be moderated.')) return;

    try {
      const res = await fetch(`/api/comments/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        toast('Comment moderated successfully', 'success');
        fetchComments();
      } else {
        toast('Failed to moderate comment', 'error');
      }
    } catch (e) {
      toast('Network fail', 'error');
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-3">
        <Shield className="w-12 h-12 text-rose-500 mx-auto mb-2 animate-bounce" />
        <h3 className="font-sans font-extrabold text-lg text-slate-900 dark:text-slate-100">
          Administrative Privileges Required
        </h3>
        <p className="text-sm text-slate-500 max-w-sm mx-auto">
          Access to this dashboard is restricted to validated administrators.
        </p>
        <button
          onClick={() => setView('home')}
          className="mt-4 px-5 py-2 text-xs font-semibold bg-indigo-650 hover:bg-indigo-500 text-white rounded-xl transition-all"
        >
          Return to home feed
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8 animate-fade-in">
      {/* Header Admin block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-900 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-indigo-600" />
            <h1 className="font-sans font-extrabold text-2xl sm:text-3xl text-slate-950 dark:text-slate-100">
              Administrative Console
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 pl-1">
            System logs, quantitative metrics, comment moderation, and actor directories.
          </p>
        </div>

        {/* Sub Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-150/70 p-1 rounded-2xl border border-slate-200/50 dark:bg-slate-900 dark:border-slate-800">
          <button
            onClick={() => setActiveSubTab('stats')}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'stats'
                ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-850 dark:text-slate-400'
            }`}
          >
            Metrics Overview
          </button>
          <button
            onClick={() => setActiveSubTab('users')}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'users'
                ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-850 dark:text-slate-400'
            }`}
          >
            Users System ({usersList.length || '...'})
          </button>
          <button
            onClick={() => setActiveSubTab('posts')}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'posts'
                ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-850 dark:text-slate-400'
            }`}
          >
            Articles Directory
          </button>
          <button
            onClick={() => setActiveSubTab('comments')}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeSubTab === 'comments'
                ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-850 dark:text-slate-400'
            }`}
          >
            Moderate Comments
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center animate-pulse">
          <div className="w-8 h-8 rounded-full border-4 border-indigo-650 border-t-transparent animate-spin mx-auto mb-3"></div>
          <p className="text-slate-400 text-xs font-sans">Compiling administrative telemetry...</p>
        </div>
      ) : activeSubTab === 'stats' && stats ? (
        /* CORE TELEMETRY CHARTS AND STAT CARDS PANEL */
        <div className="space-y-10 animate-fade-in">
          {/* Top Cards grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-3xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 flex items-center gap-4 shadow-sm">
              <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold tracking-wider text-slate-450">Articles published</p>
                <h3 className="font-sans font-extrabold text-2xl text-slate-850 dark:text-slate-100">{stats.postsCount}</h3>
              </div>
            </div>

            <div className="p-6 rounded-3xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 flex items-center gap-4 shadow-sm">
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                <MessageSquare className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold tracking-wider text-slate-450">Active comments</p>
                <h3 className="font-sans font-extrabold text-2xl text-slate-850 dark:text-slate-100">{stats.commentsCount}</h3>
              </div>
            </div>

            <div className="p-6 rounded-3xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 flex items-center gap-4 shadow-sm">
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold tracking-wider text-slate-450">Accounts registered</p>
                <h3 className="font-sans font-extrabold text-2xl text-slate-850 dark:text-slate-100">{stats.usersCount}</h3>
              </div>
            </div>

            <div className="p-6 rounded-3xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 flex items-center gap-4 shadow-sm">
              <div className="p-3.5 rounded-2xl bg-violet-50 dark:bg-violet-950 text-violet-600 dark:text-violet-400">
                <Eye className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold tracking-wider text-slate-450">Combined reads</p>
                <h3 className="font-sans font-extrabold text-2xl text-slate-850 dark:text-slate-100">{stats.viewsCount}</h3>
              </div>
            </div>
          </div>

          {/* Recharts Graphical Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Category distribution */}
            <div className="p-5 sm:p-6 rounded-3xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 space-y-6">
              <div className="flex items-center gap-2">
                <BarChartIcon className="w-4.5 h-4.5 text-indigo-500" />
                <h3 className="font-sans font-bold text-sm text-slate-900 dark:text-slate-100">Category Publications Split</h3>
              </div>
              <div className="h-64 mt-4 text-xs font-mono">
                {stats.postsByCategory && stats.postsByCategory.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.postsByCategory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="category" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip cursor={{ fill: '#f8fafc' }} />
                      <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-slate-400">No category telemetry values.</div>
                )}
              </div>
            </div>

            {/* Comment frequency */}
            <div className="p-5 sm:p-6 rounded-3xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 space-y-6">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4.5 h-4.5 text-emerald-500" />
                <h3 className="font-sans font-bold text-sm text-slate-900 dark:text-slate-100">Comment creation timeline frequency</h3>
              </div>
              <div className="h-64 mt-4 text-xs font-mono">
                {stats.commentsOverTime && stats.commentsOverTime.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={stats.commentsOverTime} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="date" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip />
                      <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-slate-400">No comment velocity values.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : activeSubTab === 'users' ? (
        /* USER ROSTER TABLE */
        <div className="p-6 rounded-3xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 overflow-hidden shadow-sm animate-fade-in">
          <h3 className="font-sans font-bold text-base text-slate-900 dark:text-slate-100 mb-4">User Accounts Registry</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm font-sans border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-850 text-slate-400 font-bold text-xs uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900">
                  <th className="p-3">Avatar & Name</th>
                  <th className="p-3">Email Address</th>
                  <th className="p-3">Role Details</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-slate-700 dark:text-slate-350">
                {usersList.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-400">No registered profiles in database index.</td>
                  </tr>
                ) : (
                  usersList.map((usr) => (
                    <tr key={usr.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-900/10">
                      <td className="p-3 font-semibold flex items-center gap-2.5">
                        <img src={usr.avatar} alt={usr.name} className="w-8 h-8 rounded-full object-cover" referrerPolicy="no-referrer" />
                        <div>
                          <p>{usr.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono font-medium">{usr.id}</p>
                        </div>
                      </td>
                      <td className="p-3">{usr.email}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10.5px] font-extrabold uppercase font-sans border ${
                          usr.role === 'admin'
                            ? 'bg-indigo-50 border-indigo-100 text-indigo-700 dark:bg-indigo-950/20 dark:border-indigo-900'
                            : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-900 dark:border-slate-800'
                        }`}>
                          {usr.role}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => handlePruneUser(usr.id, usr.name)}
                          className="p-1.5 rounded-lg border hover:border-rose-600 hover:text-rose-600 transition-colors cursor-pointer"
                          title="Prune user actor account"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeSubTab === 'posts' ? (
        /* POSTS ROSTER TABLE */
        <div className="p-6 rounded-3xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 overflow-hidden shadow-sm animate-fade-in">
          <h3 className="font-sans font-bold text-base text-slate-900 dark:text-slate-100 mb-4">Articles Manager</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm font-sans border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-850 text-slate-400 font-bold text-xs uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900">
                  <th className="p-3">Article Title</th>
                  <th className="p-3">Author</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Stats</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-slate-705 dark:text-slate-350">
                {postsList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400">No published database articles.</td>
                  </tr>
                ) : (
                  postsList.map((pst) => (
                    <tr key={pst.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-900/10">
                      <td className="p-3 shrink-0 max-w-sm">
                        <p
                          onClick={() => setView('post-details', { slug: pst.slug })}
                          className="font-semibold text-slate-800 dark:text-slate-250 hover:underline cursor-pointer truncate"
                        >
                          {pst.title}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono truncate">{pst.slug}</p>
                      </td>
                      <td className="p-3 font-medium text-xs">{pst.authorName}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase bg-slate-50 border dark:bg-slate-900 dark:border-slate-800">{pst.category}</span>
                      </td>
                      <td className="p-3 font-mono text-xs text-slate-400 shrink-0">
                        {pst.viewsCount} reads • {pst.likesCount} likes
                      </td>
                      <td className="p-3 text-center shrink-0">
                        <button
                          onClick={() => handlePrunePost(pst.id, pst.title)}
                          className="p-1.5 rounded-lg border hover:border-rose-600 hover:text-rose-400 cursor-pointer transition-colors"
                          title="Purge article"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* COMMENTS MODERATE TAB */
        <div className="p-6 rounded-3xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 overflow-hidden shadow-sm animate-fade-in">
          <div className="mb-4">
            <h3 className="font-sans font-bold text-base text-slate-900 dark:text-slate-100">Conversations Moderation Dashboard</h3>
            <p className="text-[11px] text-slate-400">Administrators can review and delete off-topic or inappropriate user communications instantly.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm font-sans border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-850 text-slate-400 font-bold text-xs uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900">
                  <th className="p-3">Author Info</th>
                  <th className="p-3">Comment Content Text</th>
                  <th className="p-3">Created Date</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-slate-700 dark:text-slate-350">
                {commentsList.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-400">No active thread comments found on the platform.</td>
                  </tr>
                ) : (
                  commentsList.map((cmt) => (
                    <tr key={cmt.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-900/10">
                      <td className="p-3 font-semibold text-xs flex items-center gap-2">
                        <img src={cmt.authorAvatar} className="w-6 h-6 rounded-full object-cover" />
                        <span>{cmt.authorName}</span>
                      </td>
                      <td className="p-3 font-sans shrink-0 max-w-sm truncate text-xs">
                        {cmt.content}
                      </td>
                      <td className="p-3 font-mono text-xs text-slate-400 shrink-0">
                        {new Date(cmt.createdAt).toLocaleDateString()}
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => handlePruneComment(cmt.id)}
                          className="p-1.5 rounded-lg border hover:border-rose-600 hover:text-rose-600 cursor-pointer transition-colors"
                          title="Moderate and delete response thread"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
