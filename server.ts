import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import {
  getUsers,
  saveUsers,
  getPosts,
  savePosts,
  getComments,
  saveComments,
  getCategories,
  saveCategories,
  seedDatabase,
} from './src/server/db';
import { User, Post, Comment, Category, AppStats } from './src/types';

const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'blog-platform-secret-key-9972';

// Safe slug generator helper
function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function startServer() {
  // Ensure seed data loaded
  await seedDatabase();

  const app = express();
  app.use(express.json());

  // Log requests for server intelligence
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
  });

  // Authenticaton Middleware
  const authenticateToken = (req: any, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) {
        return res.status(403).json({ error: 'Invalid or expired session token' });
      }
      req.user = user;
      next();
    });
  };

  // Admin Verification Middleware
  const requireAdmin = (req: any, res: Response, next: NextFunction) => {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Administrative privileges required' });
    }
    next();
  };

  // -------------------------------------------------------------
  // AUTH ROUTES
  // -------------------------------------------------------------

  // Register
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const { name, email, password } = req.body;
      if (!name || !email || !password) {
        return res.status(400).json({ error: 'Name, email, and password are required' });
      }

      const users = getUsers();
      const existingUser = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (existingUser) {
        return res.status(400).json({ error: 'An account with this email already exists' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = {
        id: `user-${Date.now()}`,
        name,
        email: email.toLowerCase(),
        role: 'user' as const,
        bio: '',
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
        bookmarks: [],
        likes: [],
        createdAt: new Date().toISOString(),
        passwordHash: hashedPassword,
      };

      users.push(newUser);
      saveUsers(users);

      const token = jwt.sign({ id: newUser.id, email: newUser.email, role: newUser.role }, JWT_SECRET, {
        expiresIn: '7d',
      });

      const { passwordHash, ...userResponse } = newUser;
      res.status(201).json({ user: userResponse, token });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Registration failed' });
    }
  });

  // Login
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }

      const users = getUsers();
      const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const validPassword = await bcrypt.compare(password, user.passwordHash);
      if (!validPassword) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, {
        expiresIn: '7d',
      });

      const { passwordHash, ...userResponse } = user;
      res.json({ user: userResponse, token });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Login failed' });
    }
  });

  // Get current user profile
  app.get('/api/auth/me', authenticateToken, (req: any, res: Response) => {
    const users = getUsers();
    const user = users.find((u) => u.id === req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User session not found' });
    }
    const { passwordHash, ...userResponse } = user;
    res.json(userResponse);
  });

  // Update profile
  app.put('/api/auth/profile', authenticateToken, (req: any, res: Response) => {
    try {
      const { name, bio, avatar } = req.body;
      const users = getUsers();
      const userIndex = users.findIndex((u) => u.id === req.user.id);

      if (userIndex === -1) {
        return res.status(404).json({ error: 'User does not exist' });
      }

      if (name) users[userIndex].name = name;
      if (bio !== undefined) users[userIndex].bio = bio;
      if (avatar !== undefined) users[userIndex].avatar = avatar;

      saveUsers(users);

      // Sync user profile state inside existing blog posts to avoid mismatch
      const posts = getPosts();
      let changed = false;
      posts.forEach((p) => {
        if (p.authorId === req.user.id) {
          if (name) p.authorName = name;
          if (avatar) p.authorAvatar = avatar;
          changed = true;
        }
      });
      if (changed) savePosts(posts);

      const { passwordHash, ...userResponse } = users[userIndex];
      res.json(userResponse);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to update profile' });
    }
  });


  // -------------------------------------------------------------
  // POSTS ROUTES
  // -------------------------------------------------------------

  // Get list with search, filter, and pagination
  app.get('/api/posts', (req: Request, res: Response) => {
    try {
      const search = req.query.search as string;
      const category = req.query.category as string;
      const tag = req.query.tag as string;
      const authorId = req.query.authorId as string;
      const page = parseInt(req.query.page as string || '1', 10);
      const limit = parseInt(req.query.limit as string || '6', 10);

      let posts = getPosts();

      // Filter by search query (title, summary, tags)
      if (search) {
        const query = search.toLowerCase();
        posts = posts.filter(
          (p) =>
            p.title.toLowerCase().includes(query) ||
            p.summary.toLowerCase().includes(query) ||
            p.tags.some((t) => t.toLowerCase().includes(query))
        );
      }

      // Filter by category slug/name
      if (category) {
        posts = posts.filter((p) => p.category.toLowerCase() === category.toLowerCase());
      }

      // Filter by tag
      if (tag) {
        posts = posts.filter((p) => p.tags.some((t) => t.toLowerCase() === tag.toLowerCase()));
      }

      // Filter by author
      if (authorId) {
        posts = posts.filter((p) => p.authorId === authorId);
      }

      // Sort by newer posts first
      posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      // Pagination calculation
      const totalPosts = posts.length;
      const startIndex = (page - 1) * limit;
      const paginatedPosts = posts.slice(startIndex, startIndex + limit);
      const totalPages = Math.ceil(totalPosts / limit);

      res.json({
        posts: paginatedPosts,
        totalPosts,
        page,
        limit,
        totalPages,
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to fetch posts' });
    }
  });

  // Get single post by slug
  app.get('/api/posts/:slug', (req: Request, res: Response) => {
    try {
      const { slug } = req.params;
      const posts = getPosts();
      const index = posts.findIndex((p) => p.slug === slug);

      if (index === -1) {
        return res.status(404).json({ error: 'Post not found' });
      }

      // Increment views
      posts[index].viewsCount += 1;
      savePosts(posts);

      res.json(posts[index]);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to find post content' });
    }
  });

  // Create post
  app.post('/api/posts', authenticateToken, (req: any, res: Response) => {
    try {
      const { title, content, summary, featuredImage, category, tags } = req.body;
      if (!title || !content || !summary || !category) {
        return res.status(400).json({ error: 'Title, summary, body content, and category are required' });
      }

      const users = getUsers();
      const author = users.find((u) => u.id === req.user.id);
      if (!author) {
        return res.status(404).json({ error: 'Author account not found' });
      }

      const baseSlug = generateSlug(title);
      const posts = getPosts();
      let uniqueSlug = baseSlug;
      let suffix = 1;
      while (posts.some((p) => p.slug === uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${suffix}`;
        suffix++;
      }

      const cleanTags = Array.isArray(tags)
        ? tags.map((t: string) => t.trim().toLowerCase()).filter(Boolean)
        : [];

      const newPost: Post = {
        id: `post-${Date.now()}`,
        title,
        slug: uniqueSlug,
        content,
        summary,
        featuredImage: featuredImage || 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=800&auto=format&fit=crop',
        category,
        tags: cleanTags,
        authorId: author.id,
        authorName: author.name,
        authorAvatar: author.avatar,
        likesCount: 0,
        viewsCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      posts.push(newPost);
      savePosts(posts);

      res.status(201).json(newPost);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to publish post' });
    }
  });

  // Update post
  app.put('/api/posts/:id', authenticateToken, (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const { title, content, summary, featuredImage, category, tags } = req.body;
      const posts = getPosts();
      const index = posts.findIndex((p) => p.id === id);

      if (index === -1) {
        return res.status(404).json({ error: 'Post not found' });
      }

      // Authorization guard: Only author or admin
      if (posts[index].authorId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized to edit this post' });
      }

      if (title) {
        posts[index].title = title;
        // Optionally update slug if requested but sometimes keeping original slug is better for SEO
      }
      if (content) posts[index].content = content;
      if (summary) posts[index].summary = summary;
      if (featuredImage !== undefined) posts[index].featuredImage = featuredImage;
      if (category) posts[index].category = category;
      if (tags && Array.isArray(tags)) {
        posts[index].tags = tags.map((t: string) => t.trim().toLowerCase()).filter(Boolean);
      }

      posts[index].updatedAt = new Date().toISOString();
      savePosts(posts);

      res.json(posts[index]);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to save edits' });
    }
  });

  // Delete post
  app.delete('/api/posts/:id', authenticateToken, (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const posts = getPosts();
      const index = posts.findIndex((p) => p.id === id);

      if (index === -1) {
        return res.status(404).json({ error: 'Post not found' });
      }

      // Authorization guard: Only author or admin
      if (posts[index].authorId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized to delete this post' });
      }

      const deletedPost = posts.splice(index, 1)[0];
      savePosts(posts);

      // Clean comments belong to deleted post
      let comments = getComments();
      comments = comments.filter((c) => c.postId !== id);
      saveComments(comments);

      res.json({ message: 'Post and its associated thread comments successfully purged', deletedPost });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to purge post' });
    }
  });

  // Like/Unlike post toggle
  app.post('/api/posts/:id/like', authenticateToken, (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const users = getUsers();
      const posts = getPosts();

      const userIndex = users.findIndex((u) => u.id === req.user.id);
      const postIndex = posts.findIndex((p) => p.id === id);

      if (userIndex === -1 || postIndex === -1) {
        return res.status(404).json({ error: 'User or content not found' });
      }

      const likedIndex = users[userIndex].likes.indexOf(id);
      let liked = false;

      if (likedIndex === -1) {
        // Like behavior
        users[userIndex].likes.push(id);
        posts[postIndex].likesCount += 1;
        liked = true;
      } else {
        // Unlike behavior
        users[userIndex].likes.splice(likedIndex, 1);
        posts[postIndex].likesCount = Math.max(0, posts[postIndex].likesCount - 1);
        liked = false;
      }

      saveUsers(users);
      savePosts(posts);

      res.json({ liked, likesCount: posts[postIndex].likesCount });
    } catch (err: any) {
      res.status(500).json({ error: 'Operation failed' });
    }
  });

  // Bookmark/Unbookmark post toggle
  app.post('/api/posts/:id/bookmark', authenticateToken, (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const users = getUsers();
      const posts = getPosts();

      const userIndex = users.findIndex((u) => u.id === req.user.id);
      const postExists = posts.some((p) => p.id === id);

      if (userIndex === -1 || !postExists) {
        return res.status(404).json({ error: 'User or blog post not found' });
      }

      const bookmarkIndex = users[userIndex].bookmarks.indexOf(id);
      let bookmarked = false;

      if (bookmarkIndex === -1) {
        users[userIndex].bookmarks.push(id);
        bookmarked = true;
      } else {
        users[userIndex].bookmarks.splice(bookmarkIndex, 1);
        bookmarked = false;
      }

      saveUsers(users);

      res.json({ bookmarked });
    } catch (err: any) {
      res.status(500).json({ error: 'Operation failed' });
    }
  });


  // -------------------------------------------------------------
  // COMMENTS ROUTES
  // -------------------------------------------------------------

  // Fetch comments by postId, returned as a beautiful hierarchical tree
  app.get('/api/comments/:postId', (req: Request, res: Response) => {
    try {
      const { postId } = req.params;
      const allComments = getComments();

      // Filter to target post and sort chronologically (oldest first so replies map correctly to parents)
      const postComments = allComments
        .filter((c) => c.postId === postId)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

      // Organize hierarchical replies map
      const rootComments: Comment[] = [];
      const commentMap: { [id: string]: Comment & { replies: Comment[] } } = {};

      // Initialize mapping dictionary
      postComments.forEach((c) => {
        commentMap[c.id] = { ...c, replies: [] };
      });

      // Assemble the comments graph tree
      postComments.forEach((c) => {
        const mapped = commentMap[c.id];
        if (c.parentId && commentMap[c.parentId]) {
          commentMap[c.parentId].replies.push(mapped);
        } else {
          rootComments.push(mapped);
        }
      });

      // Sort root comments with newer threads on top for beautiful presentation
      rootComments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      res.json(rootComments);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to compile conversations thread' });
    }
  });

  // Add Comment on target article
  app.post('/api/comments', authenticateToken, (req: any, res: Response) => {
    try {
      const { postId, parentId, content } = req.body;
      if (!postId || !content) {
        return res.status(400).json({ error: 'postId and content are required' });
      }

      const users = getUsers();
      const user = users.find((u) => u.id === req.user.id);
      if (!user) {
        return res.status(404).json({ error: 'User account not found' });
      }

      const comments = getComments();

      if (parentId) {
        const parentExists = comments.some((c) => c.id === parentId);
        if (!parentExists) {
          return res.status(404).json({ error: 'Parent comment thread no longer active' });
        }
      }

      const newComment: Comment = {
        id: `comment-${Date.now()}`,
        postId,
        parentId: parentId || null,
        content,
        authorId: user.id,
        authorName: user.name,
        authorAvatar: user.avatar,
        createdAt: new Date().toISOString(),
      };

      comments.push(newComment);
      saveComments(comments);

      res.status(201).json(newComment);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to post comment' });
    }
  });

  // Edit comment content
  app.put('/api/comments/:id', authenticateToken, (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const { content } = req.body;
      if (!content) {
        return res.status(400).json({ error: 'Comment body content is required' });
      }

      const comments = getComments();
      const index = comments.findIndex((c) => c.id === id);

      if (index === -1) {
        return res.status(404).json({ error: 'Comment record not found' });
      }

      if (comments[index].authorId !== req.user.id) {
        return res.status(403).json({ error: 'Unauthorized to edit this comment' });
      }

      comments[index].content = content;
      saveComments(comments);

      res.json(comments[index]);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to save changes' });
    }
  });

  // Delete own comment or administrative delete
  app.delete('/api/comments/:id', authenticateToken, (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const comments = getComments();
      const index = comments.findIndex((c) => c.id === id);

      if (index === -1) {
        return res.status(404).json({ error: 'Comment not found' });
      }

      // Author or Admin check
      if (comments[index].authorId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized to delete this comment' });
      }

      const targetId = comments[index].id;

      // Recursive removal of replies to preserve data sanity
      const commentsToKeep = comments.filter((c) => c.id !== targetId && c.parentId !== targetId);
      saveComments(commentsToKeep);

      res.json({ message: 'Comment thread deleted successfully' });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to delete Comment' });
    }
  });


  // -------------------------------------------------------------
  // CATEGORIES ROUTES
  // -------------------------------------------------------------

  app.get('/api/categories', (req: Request, res: Response) => {
    try {
      const categories = getCategories();
      res.json(categories);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to fetch categories list' });
    }
  });

  app.post('/api/categories', authenticateToken, (req: any, res: Response) => {
    try {
      const { name, description } = req.body;
      if (!name) {
        return res.status(400).json({ error: 'Category name is required' });
      }

      const slug = generateSlug(name);
      const categories = getCategories();

      if (categories.some((c) => c.slug === slug)) {
        return res.status(400).json({ error: 'A folder directory with this category already exists' });
      }

      const newCategory: Category = {
        id: `cat-${Date.now()}`,
        name,
        slug,
        description: description || '',
      };

      categories.push(newCategory);
      saveCategories(categories);

      res.status(201).json(newCategory);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to establish category file' });
    }
  });


  // -------------------------------------------------------------
  // ADMINISTRATIVE WORKSPACE REPORTS (STATS)
  // -------------------------------------------------------------

  app.get('/api/admin/stats', authenticateToken, requireAdmin, (req: any, res: Response) => {
    try {
      const posts = getPosts();
      const comments = getComments();
      const users = getUsers();

      const postsCount = posts.length;
      const commentsCount = comments.length;
      const usersCount = users.length;
      const viewsCount = posts.reduce((sum, p) => sum + p.viewsCount, 0);

      // Group count by category
      const categoriesMap: { [key: string]: number } = {};
      posts.forEach((p) => {
        categoriesMap[p.category] = (categoriesMap[p.category] || 0) + 1;
      });

      const postsByCategory = Object.keys(categoriesMap).map((catName) => ({
        category: catName,
        count: categoriesMap[catName],
      }));

      // Group comments over time (last 7 days helper)
      const datesMap: { [key: string]: number } = {};
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        datesMap[dateStr] = 0;
      }

      comments.forEach((c) => {
        const dateStr = new Date(c.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (datesMap[dateStr] !== undefined) {
          datesMap[dateStr] += 1;
        }
      });

      const commentsOverTime = Object.keys(datesMap).map((dt) => ({
        date: dt,
        count: datesMap[dt],
      }));

      const payload: AppStats = {
        postsCount,
        commentsCount,
        usersCount,
        viewsCount,
        postsByCategory,
        commentsOverTime,
      };

      res.json(payload);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to query workspace telemetry stats' });
    }
  });

  // Manage Users Accounts
  app.get('/api/admin/users', authenticateToken, requireAdmin, (req: any, res: Response) => {
    try {
      const users = getUsers();
      const trimmedUsers = users.map(({ passwordHash, ...safeUser }) => safeUser);
      res.json(trimmedUsers);
    } catch (err: any) {
      res.status(500).json({ error: 'Query execution failed' });
    }
  });

  // Prune User Account
  app.delete('/api/admin/users/:id', authenticateToken, requireAdmin, (req: any, res: Response) => {
    try {
      const { id } = req.params;
      if (id === req.user.id) {
        return res.status(400).json({ error: 'You cannot delete your own administrative account' });
      }

      const users = getUsers();
      const index = users.findIndex((u) => u.id === id);

      if (index === -1) {
        return res.status(404).json({ error: 'Account record not found' });
      }

      const removedUser = users.splice(index, 1)[0];
      saveUsers(users);

      res.json({ message: 'User account removed successfully', removedUser: { id: removedUser.id, email: removedUser.email } });
    } catch (err: any) {
      res.status(500).json({ error: 'Pruning user account failed' });
    }
  });


  // -------------------------------------------------------------
  // SMART AI BLOGGING GENERATOR (GEMINI Integration)
  // -------------------------------------------------------------
  app.post('/api/ai/generate', authenticateToken, async (req: any, res: Response) => {
    const { title, prompt, category } = req.body || {};
    try {
      if (!title) {
        return res.status(400).json({ error: 'A Title is required to seed the intelligence model.' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.status(200).json({
          offlineFallback: true,
          title,
          summary: `Exploring the depths of ${title}. [Configure GEMINI_API_KEY in the secrets box to unlock complete server-side smart-writing generating automatic outlines, paragraphs, and tags]`,
          content: `<p>This is a custom-seeded, high-quality outline generated in standard text editor mode.</p>
<h3>Drafting of ${title}</h3>
<p>To fully experience instantaneous content synthesis, configure your custom Gemini API Key via the active workspace Secrets parameter in the AI Studio side config panels. Once set, the system leverages <strong>gemini-3.5-flash</strong> model output to write descriptive markdown structures, category associations, and tags on any topic instantly.</p>
<p>Feel free to edit this body container manually in our beautiful rich text blogging UI editor panel!</p>`,
          tags: ['offline-preview', 'draft', category || 'General'],
          categoriesSuggestion: [category || 'Technology'],
        });
      }

      // Initialize Google Gen AI
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemPrompt = `You are an elite, highly professional tech-blogger and professional editor.
Generate a structured, engaging, blog article based on the title and constraints provided.
Keep typography elegant, using clean semantic HTML markup inside the "content" string.
Your response MUST be valid JSON conforming EXACTLY to this schema structure:
{
  "title": "A highly punchy final title",
  "summary": "A 2-sentence captivating summary of the article",
  "content": "Full article body utilizing beautiful HTML (use <h3>, <p>, <ul>, <li>, <strong>, <blockquote>). Ensure no outer markdown wrap, only the raw HTML code",
  "tags": ["tag1", "tag2", "tag3"]
}`;

      const userMessage = `Title: "${title}"
Optional user context/ideas: "${prompt || 'None'}"
Recommended Category: "${category || 'General'}"`;

      const aiResponse = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: userMessage,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          temperature: 0.8,
        },
      });

      const responseText = aiResponse.text;
      if (!responseText) {
        throw new Error('Empth response from Gemini');
      }

      const generatedData = JSON.parse(responseText.trim());
      res.json(generatedData);
    } catch (err: any) {
      console.error('Gemini content synthesis failed:', err);
      res.status(200).json({
        offlineFallback: true,
        title,
        summary: `Comprehensive overview regarding ${title}.`,
        content: `<p>A default rich article has been draft-generated because the AI processor encountered an initialization block. Error info: ${err.message || 'Key configuration status'}.</p>
<p>You can write and edit this outline directly inside the editor box immediately!</p>`,
        tags: ['draft', 'learning'],
      });
    }
  });


  // -------------------------------------------------------------
  // VITE & STATIC FILES ROUTING IN Express v4
  // -------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Mounted Vite Middleware in Development.');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log(`Serving static files out of ${distPath}`);
  }

  // Start listener
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`===============================================`);
    console.log(`🚀 Blog Express API runs at http://0.0.0.0:${PORT}`);
    console.log(`===============================================`);
  });
}

startServer().catch((err) => {
  console.error('Critical Server Boot Failure:', err);
});
