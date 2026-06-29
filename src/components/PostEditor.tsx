import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from './Toast';
import {
  Sparkles,
  Save,
  Trash2,
  Image,
  Tag,
  Plus,
  X,
  Eye,
  Edit2,
  FileText,
  AlertCircle,
  Heading,
  Heading3,
  Quote,
  Bold,
} from 'lucide-react';
import { Post, Category } from '../types';

interface PostEditorProps {
  postIdToEdit: string | null; // Null means create mode
  token: string | null;
  onPostPublished: (slug: string) => void;
  onCancel: () => void;
  categories: Category[];
}

const PRESET_BANNERS = [
  { name: 'Abstract AI Code', url: 'https://images.unsplash.com/photo-1677442136019-21780efad99a?w=800&auto=format&fit=crop' },
  { name: 'Minimalist UI', url: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&auto=format&fit=crop' },
  { name: 'Productivity Desk', url: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=800&auto=format&fit=crop' },
  { name: 'Microchip Circuitry', url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop' },
  { name: 'Modern Laptop Working', url: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&auto=format&fit=crop' },
];

export default function PostEditor({
  postIdToEdit,
  token,
  onPostPublished,
  onCancel,
  categories,
}: PostEditorProps) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [fetchingPost, setFetchingPost] = useState(false);

  // Form Fields State
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [featuredImage, setFeaturedImage] = useState(PRESET_BANNERS[0].url);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  // AI Assistant Drawer state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  // Load existing post if in edit mode
  useEffect(() => {
    if (postIdToEdit) {
      const fetchPostDetails = async () => {
        try {
          setFetchingPost(true);
          const res = await fetch('/api/posts');
          if (res.ok) {
            const data = await res.json();
            const editingPost = data.posts.find((p: Post) => p.id === postIdToEdit);
            if (editingPost) {
              setTitle(editingPost.title);
              setSummary(editingPost.summary);
              setContent(editingPost.content);
              setCategory(editingPost.category);
              setTags(editingPost.tags || []);

              if (PRESET_BANNERS.some((b) => b.url === editingPost.featuredImage)) {
                setFeaturedImage(editingPost.featuredImage);
              } else {
                setFeaturedImage('custom');
                setCustomImageUrl(editingPost.featuredImage || '');
              }
            } else {
              toast('Could not find post details inside cache', 'error');
            }
          }
        } catch (err) {
          toast('Network error finding post', 'error');
        } finally {
          setFetchingPost(false);
        }
      };
      fetchPostDetails();
    } else {
      // Default category
      if (categories.length > 0) {
        setCategory(categories[0].name);
      }
    }
  }, [postIdToEdit, categories]);

  // Insert Rich Formatting text into text-area relative to cursor
  const insertFormatting = (tagStart: string, tagEnd: string) => {
    const txtArea = document.getElementById('blog-content-textarea') as HTMLTextAreaElement;
    if (!txtArea) return;

    const startIdx = txtArea.selectionStart;
    const endIdx = txtArea.selectionEnd;
    const oldText = content;
    const highlighted = oldText.substring(startIdx, endIdx);

    const replacement = tagStart + (highlighted || 'sample text') + tagEnd;
    const newText = oldText.substring(0, startIdx) + replacement + oldText.substring(endIdx);

    setContent(newText);
    setTimeout(() => {
      txtArea.focus();
      txtArea.setSelectionRange(startIdx + tagStart.length, startIdx + tagStart.length + (highlighted || 'sample text').length);
    }, 50);
  };

  const addTag = (e: React.KeyboardEvent | React.MouseEvent) => {
    if (e.type === 'keydown' && (e as React.KeyboardEvent).key !== 'Enter' && (e as React.KeyboardEvent).key !== ',') return;
    e.preventDefault();

    const clean = tagInput.trim().toLowerCase().replace(/#/g, '');
    if (clean && !tags.includes(clean)) {
      setTags((prev) => [...prev, clean]);
      setTagInput('');
    }
  };

  const removeTag = (t: string) => {
    setTags((prev) => prev.filter((tag) => tag !== t));
  };

  // Triggers backend AI synthesis route (Gemini Powered)
  const handleAIGeneration = async () => {
    if (!title) {
      toast('Please supply a title first so the model is properly contextualized.', 'info');
      return;
    }

    try {
      setAiGenerating(true);
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title,
          prompt: aiPrompt,
          category,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.offlineFallback) {
          toast('Offline mockup generated. Configure your GEMINI_API_KEY for dynamic logs!', 'info');
        } else {
          toast('AI Drafting completed successfully!', 'success');
        }

        // Apply generated values
        if (data.title) setTitle(data.title);
        if (data.summary) setSummary(data.summary);
        if (data.content) setContent(data.content);
        if (data.tags && Array.isArray(data.tags)) setTags(data.tags);
      } else {
        toast('Gemini model error', 'error');
      }
    } catch (e) {
      toast('Network failure triggering AI generation', 'error');
    } finally {
      setAiGenerating(false);
    }
  };

  // Submit Draft to server API
  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !summary.trim() || !content.trim() || !category) {
      toast('Please complete Title, Summary, Category, and Body fields.', 'error');
      return;
    }

    const imageToSave = featuredImage === 'custom' ? customImageUrl || PRESET_BANNERS[0].url : featuredImage;

    try {
      setLoading(true);
      const url = postIdToEdit ? `/api/posts/${postIdToEdit}` : '/api/posts';
      const method = postIdToEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title,
          summary,
          content,
          featuredImage: imageToSave,
          category,
          tags,
        }),
      });

      if (res.ok) {
        const data: Post = await res.json();
        toast(postIdToEdit ? 'Article changes saved' : 'Article published successfully', 'success');
        onPostPublished(data.slug);
      } else {
        const err = await res.json();
        toast(err.error || 'Operation failed', 'error');
      }
    } catch (err) {
      toast('Network error publishing article', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (fetchingPost) {
    return (
      <div className="max-w-4xl mx-auto py-20 text-center">
        <div className="animate-spin inline-block w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full mb-3"></div>
        <p className="text-slate-400 text-sm">Synchronizing draft contents...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col md:flex-row items-start justify-between gap-4 mb-8 pb-5 border-b border-slate-100 dark:border-slate-900">
        <div>
          <h1 className="font-sans font-extrabold text-2xl sm:text-3xl text-slate-950 dark:text-slate-100">
            {postIdToEdit ? 'Edit Published Article' : 'Write New Blog Article'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Publish beautifully structured visual frameworks, code guidelines, or thoughts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Preview Toggle button */}
          <button
            onClick={() => setPreviewMode(!previewMode)}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            {previewMode ? 'Edit Mode' : 'Live Preview'}
          </button>

          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>

      {previewMode ? (
        /* Preview Frame Mode */
        <div className="p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-md space-y-6 max-w-4xl mx-auto">
          <div className="space-y-4">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              {category}
            </span>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">{title || 'Untitled Draft'}</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm italic border-l-4 pl-3">{summary || 'No summary overview provided.'}</p>
            {featuredImage && (
              <div className="aspect-video w-full rounded-2xl overflow-hidden mt-4">
                <img
                  src={featuredImage === 'custom' ? customImageUrl : featuredImage}
                  alt={title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>
          <article className="prose prose-slate dark:prose-invert max-w-none pt-4 text-slate-700 dark:text-slate-300">
            <div dangerouslySetInnerHTML={{ __html: content || '<p className="text-slate-400 italic">No body text content supplied yet.</p>' }} />
          </article>
        </div>
      ) : (
        /* Form Editor Mode */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Editing inputs */}
          <form onSubmit={handlePublish} className="lg:col-span-2 space-y-6">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 tracking-wide uppercase">
                Article Title
              </label>
              <input
                type="text"
                placeholder="The Art of High-Contrast Systems..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full p-3.5 text-base font-semibold rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 tracking-wide uppercase">
                Captivating summary
              </label>
              <textarea
                placeholder="A brief 2-sentence summary displaying inside directory listings describing article topic..."
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                rows={2}
                maxLength={250}
                className="w-full p-3 text-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Visual Text Formatting Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 tracking-wide uppercase">
                  Article Content body (HTML syntax)
                </label>
                <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-xl border border-slate-200/50 dark:border-slate-800/50">
                  <button
                    type="button"
                    onClick={() => insertFormatting('<h3>', '</h3>')}
                    className="p-1 rounded hover:bg-white dark:hover:bg-slate-850 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                    title="Insert Subheading 3"
                  >
                    <Heading3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('<strong>', '</strong>')}
                    className="p-1 rounded hover:bg-white dark:hover:bg-slate-850 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                    title="Insert Bold Font"
                  >
                    <Bold className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormatting('<blockquote>', '</blockquote>')}
                    className="p-1 rounded hover:bg-white dark:hover:bg-slate-850 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                    title="Insert Blockquote element"
                  >
                    <Quote className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <textarea
                id="blog-content-textarea"
                placeholder="Write your article utilizing beautiful, standard HTML blocks. For example: <p>Paragraph</p>, <h3>Heading</h3>, <blockquote>Insight quotation</blockquote>..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={12}
                className="w-full p-4 font-mono text-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 inline-flex items-center gap-2 text-sm font-bold shadow bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl disabled:opacity-50 transition-all cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {postIdToEdit ? 'Save Article' : 'Publish Article'}
              </button>
            </div>
          </form>

          {/* Right Parameters panel */}
          <div className="space-y-6">
            {/* AI drafting tool */}
            <div className="p-5 rounded-3xl border border-indigo-100 dark:border-indigo-900 bg-indigo-50/20 dark:bg-indigo-950/20 space-y-4">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-indigo-600 text-white">
                  <Sparkles className="w-4 h-4" />
                </div>
                <h3 className="font-sans font-extrabold text-sm text-slate-800 dark:text-slate-100">
                  AI Smart Draft Assistant
                </h3>
              </div>

              <div className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400 font-sans leading-relaxed">
                  Enter your Title above first, then add key prompt details below. Gemini AI compiles standard content outlines, descriptions, and tags immediately.
                </p>

                <textarea
                  placeholder="e.g. Include section explaining CSS margin collapse and contrast metrics with code blocks..."
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  rows={3}
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100"
                />

                <button
                  type="button"
                  onClick={handleAIGeneration}
                  disabled={aiGenerating || !title}
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-colors cursor-pointer disabled:opacity-45"
                >
                  {aiGenerating ? (
                    <>
                      <div className="animate-spin w-3 h-3 border-2 border-white border-t-transparent rounded-full"></div>
                      Generating outline...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      Create Draft Outline
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Category selection */}
            <div className="p-5 rounded-3xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 space-y-3">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 tracking-wide uppercase">
                Choose Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-850 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-150 focus:outline-none focus:ring-1 focus:ring-indigo-550"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Tags section */}
            <div className="p-5 rounded-3xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 space-y-3.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 tracking-wide uppercase">
                Keywords and tags
              </label>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. css, design"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={addTag}
                  className="flex-1 p-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-804 dark:text-slate-200"
                />
                <button
                  type="button"
                  onClick={addTag}
                  className="p-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-350 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 pl-2 pr-1.5 py-0.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/80 text-xs font-mono font-medium text-slate-600 dark:text-slate-400"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="text-slate-400 hover:text-rose-600 p-0.5 rounded"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Covered image select UI */}
            <div className="p-5 rounded-3xl border border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-950 space-y-4">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 tracking-wide uppercase">
                Cover Image Banner
              </label>

              <div className="grid grid-cols-2 gap-2">
                {PRESET_BANNERS.map((banner) => (
                  <div
                    key={banner.name}
                    onClick={() => {
                      setFeaturedImage(banner.url);
                    }}
                    className={`aspect-video rounded-xl overflow-hidden cursor-pointer border-2 relative transition-all ${
                      featuredImage === banner.url ? 'border-indigo-600 shadow-sm shadow-indigo-100' : 'border-transparent opacity-75Hover hover:opacity-100'
                    }`}
                  >
                    <img src={banner.url} alt={banner.name} className="w-full h-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 bg-black/60 p-1 text-[8.5px] font-medium text-white text-center truncate">
                      {banner.name}
                    </div>
                  </div>
                ))}
                <div
                  onClick={() => {
                    setFeaturedImage('custom');
                  }}
                  className={`aspect-video rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-2 cursor-pointer transition-colors ${
                    featuredImage === 'custom'
                      ? 'border-indigo-600 text-indigo-600 bg-indigo-50/10'
                      : 'border-slate-300 dark:border-slate-800 text-slate-400 hover:border-slate-450 hover:bg-slate-50/50'
                  }`}
                >
                  <Image className="w-4 h-4 mb-1" />
                  <span className="text-[9px] font-semibold uppercase">Custom URL</span>
                </div>
              </div>

              {featuredImage === 'custom' && (
                <div className="space-y-1 pt-1.5">
                  <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider pl-0.5">Custom CDN Link</span>
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/... or custom png link"
                    value={customImageUrl}
                    onChange={(e) => setCustomImageUrl(e.target.value)}
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
