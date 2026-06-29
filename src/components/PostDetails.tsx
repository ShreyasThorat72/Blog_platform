import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from './Toast';
import { getCategoryStyles } from './HomeFeed';
import {
  Heart,
  Bookmark,
  ChevronLeft,
  Clock,
  MessageSquare,
  Edit,
  Trash2,
  Check,
  X,
  CornerDownRight,
  Send,
  Eye,
  AlertCircle,
} from 'lucide-react';
import { Post, Comment } from '../types';

interface PostDetailsProps {
  postSlug: string;
  onBack: () => void;
  onEditPost: (id: string) => void;
  token: string | null;
  openLoginModal: () => void;
}

export default function PostDetails({
  postSlug,
  onBack,
  onEditPost,
  token,
  openLoginModal,
}: PostDetailsProps) {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();

  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New root-level comment input
  const [newCommentText, setNewCommentText] = useState('');
  const [commenting, setCommenting] = useState(false);

  // States to keep track of likes & bookmarks locally (as mirrors of DB)
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);

  // Load post details and comments
  const loadContent = async () => {
    try {
      setLoading(true);
      setError(null);

      // 1. Fetch Post details
      const postRes = await fetch(`/api/posts/${postSlug}`);
      if (!postRes.ok) {
        throw new Error('Failed to find article content');
      }
      const postData: Post = await postRes.json();
      setPost(postData);
      setLikesCount(postData.likesCount);

      // Mirror bookmark and like
      if (user) {
        setLiked(user.likes.includes(postData.id));
        setBookmarked(user.bookmarks.includes(postData.id));
      }

      // 2. Fetch comments tree
      const commentsRes = await fetch(`/api/comments/${postData.id}`);
      if (commentsRes.ok) {
        const commentsData: Comment[] = await commentsRes.json();
        setComments(commentsData);
      }
    } catch (err: any) {
      setError(err.message || 'Error occurred while loading content');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContent();
  }, [postSlug, user?.id]);

  // Handle Like Post Action
  const handleLikeToggle = async () => {
    if (!user || !token) {
      openLoginModal();
      return;
    }
    try {
      if (!post) return;
      // Optimistic Update
      const oldLiked = liked;
      const oldLikesCount = likesCount;
      setLiked(!liked);
      setLikesCount((prev) => (oldLiked ? prev - 1 : prev + 1));

      const res = await fetch(`/api/posts/${post.id}/like`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (res.ok) {
        const data = await res.json();
        setLiked(data.liked);
        setLikesCount(data.likesCount);

        // Sync with Auth Context bookmarks/likes
        const responseMe = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (responseMe.ok) {
          const freshUser = await responseMe.json();
          updateUser(freshUser);
        }
      } else {
        // Rollback on fail
        setLiked(oldLiked);
        setLikesCount(oldLikesCount);
        toast('Action failed', 'error');
      }
    } catch (e) {
      toast('Network error toggle like', 'error');
    }
  };

  // Handle Bookmark Post Action
  const handleBookmarkToggle = async () => {
    if (!user || !token) {
      openLoginModal();
      return;
    }
    try {
      if (!post) return;
      const oldBookmarked = bookmarked;
      setBookmarked(!bookmarked);

      const res = await fetch(`/api/posts/${post.id}/bookmark`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (res.ok) {
        const data = await res.json();
        setBookmarked(data.bookmarked);
        toast(data.bookmarked ? 'Article bookmarked' : 'Bookmark removed', 'success');

        // Sync with Auth Context arrays
        const responseMe = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (responseMe.ok) {
          const freshUser = await responseMe.json();
          updateUser(freshUser);
        }
      } else {
        setBookmarked(oldBookmarked);
        toast('Action failed', 'error');
      }
    } catch (e) {
      toast('Network error toggle bookmark', 'error');
    }
  };

  // Create Comment Request
  const handleAddComment = async (parentId: string | null = null, content: string) => {
    if (!user || !token) {
      openLoginModal();
      return;
    }
    if (!content.trim()) return;

    try {
      setCommenting(true);
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          postId: post?.id,
          parentId,
          content,
        }),
      });

      if (res.ok) {
        setNewCommentText('');
        toast('Comment posted successfully', 'success');
        // Refresh comments thread
        const commentsRes = await fetch(`/api/comments/${post?.id}`);
        if (commentsRes.ok) {
          const commentsData = await commentsRes.json();
          setComments(commentsData);
        }
      } else {
        const errData = await res.json();
        toast(errData.error || 'Failed to post comment', 'error');
      }
    } catch (e) {
      toast('Network error posting comment', 'error');
    } finally {
      setCommenting(false);
    }
  };

  // Edit Comment Request
  const handleEditComment = async (id: string, content: string) => {
    try {
      const res = await fetch(`/api/comments/${id}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content }),
      });

      if (res.ok) {
        toast('Comment updated', 'success');
        const commentsRes = await fetch(`/api/comments/${post?.id}`);
        if (commentsRes.ok) {
          const commentsData = await commentsRes.json();
          setComments(commentsData);
        }
      } else {
        toast('Failed to save comment edit', 'error');
      }
    } catch (e) {
      toast('Network error updating comment', 'error');
    }
  };

  // Delete Comment Request
  const handleDeleteComment = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this comment? Intersecting replies will also be removed.')) return;
    try {
      const res = await fetch(`/api/comments/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        toast('Comment deleted successfully', 'success');
        const commentsRes = await fetch(`/api/comments/${post?.id}`);
        if (commentsRes.ok) {
          const commentsData = await commentsRes.json();
          setComments(commentsData);
        }
      } else {
        toast('Deletion process failed', 'error');
      }
    } catch (e) {
      toast('Network error deleting comment', 'error');
    }
  };

  // Render Post Details elements
  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="animate-spin inline-block w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full"></div>
        <p className="text-sm font-sans text-slate-500 dark:text-slate-400">Loading publication elements...</p>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
        <h3 className="font-sans font-bold text-lg text-slate-800 dark:text-slate-200">Article Load Failed</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-md mx-auto">{error || 'Could not find the requested content.'}</p>
        <button
          onClick={onBack}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-500 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Feed
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* Back button */}
      <button
        onClick={onBack}
        className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-450 hover:text-indigo-650 dark:hover:text-indigo-400 transition-colors group cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Back to Articles Feed
      </button>

      {/* Hero Header */}
      <header className="space-y-6 mb-10">
        <div className="flex flex-wrap items-center gap-3">
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getCategoryStyles(post.category)}`}>
            {post.category}
          </span>
          <span className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 font-sans">
            <Clock className="w-3.5 h-3.5" />
            Published {new Date(post.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </span>
          <span className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 font-sans">
            <Eye className="w-3.5 h-3.5" />
            {post.viewsCount} reads
          </span>
        </div>

        <h1 className="text-2xl sm:text-3.5xl md:text-4.5xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 font-sans leading-tight">
          {post.title}
        </h1>

        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed font-sans italic border-l-4 border-slate-200 dark:border-slate-800 pl-4">
          {post.summary}
        </p>

        {/* Featured Image */}
        {post.featuredImage && (
          <div className="aspect-video w-full rounded-3xl overflow-hidden shadow-md bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-900">
            <img
              src={post.featuredImage}
              alt={post.title}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        )}

        {/* Author Bio Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl border border-slate-100 dark:border-slate-900 bg-slate-50/50 dark:bg-slate-900/10">
          <div className="flex items-center gap-3.5">
            <img
              src={post.authorAvatar || `https://api.dicebear.com/7.x/initials/svg?seed=${post.authorName}`}
              alt={post.authorName}
              className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-850"
              referrerPolicy="no-referrer"
            />
            <div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{post.authorName}</p>
              <p className="text-xs text-slate-400 dark:text-slate-500">Platform Author</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Owner Post Controls */}
            {user && (user.id === post.authorId || user.role === 'admin') && (
              <button
                onClick={() => onEditPost(post.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-400 text-slate-600 dark:text-slate-350 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all cursor-pointer"
              >
                <Edit className="w-3.5 h-3.5" />
                Edit Article
              </button>
            )}

            {/* Like */}
            <button
              onClick={handleLikeToggle}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                liked
                  ? 'bg-rose-50 border-rose-100 text-rose-600 dark:bg-rose-950/20 dark:border-rose-900/50 dark:text-rose-450'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-rose-500 dark:hover:text-rose-400'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-rose-500 text-rose-500' : ''}`} />
              {likesCount} Likes
            </button>

            {/* Bookmark */}
            <button
              onClick={handleBookmarkToggle}
              className={`p-1.5 rounded-xl border transition-all cursor-pointer ${
                bookmarked
                  ? 'bg-amber-50 border-amber-100 text-amber-600 dark:bg-amber-950/20 dark:border-amber-900/50 dark:text-amber-450'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-amber-500 dark:hover:text-amber-400'
              }`}
              title="Bookmark reading"
            >
              <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-amber-500 text-amber-500' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Styled Article text Editor */}
      <article className="prose prose-slate dark:prose-invert max-w-none mb-12 font-sans text-slate-700 dark:text-slate-300 leading-relaxed space-y-5">
        <div dangerouslySetInnerHTML={{ __html: post.content }} />
      </article>

      {/* Tags Cloud */}
      {post.tags && post.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 border-b border-slate-100 dark:border-slate-900 pb-8 mb-8">
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="px-2.5 py-1 text-xs font-mono font-medium rounded-lg bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-100 dark:border-slate-800"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* COMMENT THREADS BLOCK */}
      <section className="space-y-8" id="comment-section">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-indigo-600" />
          <h2 className="font-sans font-extrabold text-xl text-slate-900 dark:text-slate-100indigo-600">
            Conversations ({comments.reduce((acc, curr) => acc + 1 + (curr.replies?.length || 0), 0)})
          </h2>
        </div>

        {/* Root Level comment input box */}
        {user ? (
          <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5">
              <img
                src={user.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`}
                alt={user.name}
                className="w-7 h-7 rounded-full object-cover border"
                referrerPolicy="no-referrer"
              />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Share your thoughts as {user.name}</span>
            </div>
            <div className="relative">
              <textarea
                placeholder="What is your perspective concerning this topic?..."
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                rows={3}
                className="w-full p-3.5 pr-12 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100"
              />
              <button
                onClick={() => handleAddComment(null, newCommentText)}
                disabled={commenting || !newCommentText.trim()}
                className="absolute right-3.5 bottom-3.5 p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-45 disabled:hover:bg-indigo-600 transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/10 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">Please sign in to add your opinion and reply to this reading thread.</p>
            <button
              onClick={openLoginModal}
              className="mt-3.5 px-4.5 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all cursor-pointer"
            >
              Sign In Now
            </button>
          </div>
        )}

        {/* Comments Recursive Render */}
        <div className="space-y-6">
          {comments.length === 0 ? (
            <p className="text-center py-8 text-sm text-slate-400 dark:text-slate-500 font-sans">
              No comments posted concerning this article yet. Be the first to start the discussion!
            </p>
          ) : (
            comments.map((rootComment) => (
              <CommentNode
                key={rootComment.id}
                comment={rootComment}
                onReply={handleAddComment}
                onEdit={handleEditComment}
                onDelete={handleDeleteComment}
                currentUser={user}
                openLoginModal={openLoginModal}
              />
            ))
          )}
        </div>
      </section>
    </div>
  );
}

// -------------------------------------------------------------
// RECURSIVE COMMENT NODE SUB-COMPONENT
// -------------------------------------------------------------
interface CommentNodeProps {
  key?: React.Key | null;
  comment: Comment;
  onReply: (parentId: string, content: string) => Promise<void>;
  onEdit: (id: string, content: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  currentUser: any;
  openLoginModal: () => void;
  depth?: number;
}

function CommentNode({
  comment,
  onReply,
  onEdit,
  onDelete,
  currentUser,
  openLoginModal,
  depth = 0,
}: CommentNodeProps) {
  const [isReplying, setIsReplying] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [editText, setEditText] = useState(comment.content);
  const [saving, setSaving] = useState(false);

  // Author identity checks
  const isOwnComment = currentUser && currentUser.id === comment.authorId;
  const isAdmin = currentUser && currentUser.role === 'admin';

  const handleReplySubmit = async () => {
    if (!currentUser) {
      openLoginModal();
      return;
    }
    if (!replyText.trim()) return;
    setSaving(true);
    await onReply(comment.id, replyText);
    setReplyText('');
    setIsReplying(false);
    setSaving(false);
  };

  const handleEditSubmit = async () => {
    if (!editText.trim()) return;
    setSaving(true);
    await onEdit(comment.id, editText);
    setIsEditing(false);
    setSaving(false);
  };

  const formattedDate = new Date(comment.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className={`space-y-4 ${depth > 0 ? 'mt-4 pl-4 border-l-2 border-slate-100 dark:border-slate-900/80 ml-2' : ''}`}>
      <div className="p-4 rounded-2xl bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100/80 dark:border-slate-900/60 space-y-3">
        {/* Row 1: Header Meta */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src={comment.authorAvatar || `https://api.dicebear.com/7.x/initials/svg?seed=${comment.authorName}`}
              alt={comment.authorName}
              className="w-7 h-7 rounded-full object-cover border border-slate-200"
              referrerPolicy="no-referrer"
            />
            <div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {comment.authorName}
              </span>
              <span className="mx-1.5 text-slate-350">•</span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-sans">
                {formattedDate}
              </span>
            </div>
          </div>

          {/* Edit/Delete Triggers */}
          <div className="flex items-center gap-1.5">
            {isOwnComment && (
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="p-1 rounded text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
                title="Edit opinion"
              >
                <Edit className="w-3.5 h-3.5" />
              </button>
            )}
            {(isOwnComment || isAdmin) && (
              <button
                onClick={() => onDelete(comment.id)}
                className="p-1 rounded text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                title="Delete comment"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Content text */}
        {isEditing ? (
          <div className="space-y-2">
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              rows={2}
              className="w-full text-sm p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-850 dark:text-slate-100"
            />
            <div className="flex items-center gap-1.5 justify-end">
              <button
                onClick={() => setIsEditing(false)}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400 cursor-pointer"
              >
                <X className="w-3 h-3" /> Cancel
              </button>
              <button
                onClick={handleEditSubmit}
                disabled={saving || !editText.trim()}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded bg-indigo-600 text-white hover:bg-indigo-500 cursor-pointer"
              >
                <Check className="w-3 h-3" /> Save
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-600 dark:text-slate-355 font-sans whitespace-pre-line leading-relaxed pl-1">
            {comment.content}
          </p>
        )}

        {/* Row 3: Reply Button triggers */}
        {!isEditing && (
          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={() => {
                if (!currentUser) {
                  openLoginModal();
                } else {
                  setIsReplying(!isReplying);
                }
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-450 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
            >
              <CornerDownRight className="w-3.5 h-3.5" />
              Reply
            </button>
          </div>
        )}

        {/* Reply textfield box open state */}
        {isReplying && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-900/60 pl-2 space-y-2 animate-fade-in">
            <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
              <span className="font-semibold text-slate-500">Replying to {comment.authorName}</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Write nested reply..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleReplySubmit();
                }}
                className="flex-1 text-sm p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <button
                onClick={handleReplySubmit}
                disabled={saving || !replyText.trim()}
                className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Reply
              </button>
              <button
                onClick={() => setIsReplying(false)}
                className="px-2.5 py-2 border rounded-xl text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Render children replies content mapping recursively */}
      {comment.replies && comment.replies.length > 0 && (
        <div className="space-y-3">
          {comment.replies.map((reply) => (
            <CommentNode
              key={reply.id}
              comment={reply}
              onReply={onReply}
              onEdit={onEdit}
              onDelete={onDelete}
              currentUser={currentUser}
              openLoginModal={openLoginModal}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
