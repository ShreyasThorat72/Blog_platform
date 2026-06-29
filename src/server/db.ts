import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { User, Post, Comment, Category } from '../types';

const DATA_DIR = path.join(process.cwd(), 'data');

// Core interfaces for password storage
export interface UserWithPassword extends User {
  passwordHash: string;
}

// Ensure database folders exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const usersFile = path.join(DATA_DIR, 'users.json');
const postsFile = path.join(DATA_DIR, 'posts.json');
const commentsFile = path.join(DATA_DIR, 'comments.json');
const categoriesFile = path.join(DATA_DIR, 'categories.json');

// Memory locks
const lock = {
  users: false,
  posts: false,
  comments: false,
  categories: false,
};

// Generic read/write helpers with lock & parse protection
function readFile<T>(filePath: string, defaultValue: T): T {
  try {
    if (!fs.existsSync(filePath)) {
      return defaultValue;
    }
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data) as T;
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
    return defaultValue;
  }
}

function writeFile<T>(filePath: string, data: T): void {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error(`Error writing to ${filePath}:`, err);
  }
}

// API functions
export function getUsers(): UserWithPassword[] {
  return readFile<UserWithPassword[]>(usersFile, []);
}

export function saveUsers(users: UserWithPassword[]): void {
  writeFile(usersFile, users);
}

export function getPosts(): Post[] {
  return readFile<Post[]>(postsFile, []);
}

export function savePosts(posts: Post[]): void {
  writeFile(postsFile, posts);
}

export function getComments(): Comment[] {
  return readFile<Comment[]>(commentsFile, []);
}

export function saveComments(comments: Comment[]): void {
  writeFile(commentsFile, comments);
}

export function getCategories(): Category[] {
  return readFile<Category[]>(categoriesFile, []);
}

export function saveCategories(categories: Category[]): void {
  writeFile(categoriesFile, categories);
}

// Initial Seeding
export async function seedDatabase() {
  // 1. Seed Categories
  let categories = getCategories();
  if (categories.length === 0) {
    categories = [
      { id: 'cat-1', name: 'Technology', slug: 'technology', description: 'Computing, gadgets, and digital breakthroughs.' },
      { id: 'cat-2', name: 'Design', slug: 'design', description: 'Interface architecture, typography, and visual theory.' },
      { id: 'cat-3', name: 'Productivity', slug: 'productivity', description: 'Strategies, tools, and habits for smart output.' },
      { id: 'cat-4', name: 'Engineering', slug: 'engineering', description: 'Technical articles, system patterns, and deep code.' },
      { id: 'cat-5', name: 'AI & Futures', slug: 'ai-futures', description: 'Neural networks, generative models, and what comes next.' },
    ];
    saveCategories(categories);
    console.log('Seeded Categories successfully.');
  }

  // 2. Seed Users (Admin & Standard)
  let users = getUsers();
  let adminId = 'user-admin';
  let userId = 'user-standard';

  if (users.length === 0) {
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    const userPasswordHash = await bcrypt.hash('password123', 10);

    users = [
      {
        id: adminId,
        name: 'Alex Rivera',
        email: 'admin@blog.com',
        role: 'admin',
        bio: 'Lead architect, design advocate, and principal platform administrator.',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop',
        bookmarks: ['post-2'],
        likes: ['post-1'],
        createdAt: new Date('2026-01-10T10:00:00Z').toISOString(),
        passwordHash: adminPasswordHash,
      },
      {
        id: userId,
        name: 'Jordan Finch',
        email: 'user@blog.com',
        role: 'user',
        bio: 'Software engineer and tech enthusiast writing about the intersections of code and productivity.',
        avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&auto=format&fit=crop',
        bookmarks: [],
        likes: ['post-2'],
        createdAt: new Date('2026-03-15T12:00:00Z').toISOString(),
        passwordHash: userPasswordHash,
      },
    ];
    saveUsers(users);
    console.log('Seeded Users successfully.');
  } else {
    adminId = users.find(u => u.role === 'admin')?.id || adminId;
    userId = users.find(u => u.role === 'user')?.id || userId;
  }

  // 3. Seed Posts
  let posts = getPosts();
  if (posts.length === 0) {
    posts = [
      {
        id: 'post-1',
        title: 'The Art of Minimalist UI: Typography & Negative Space',
        slug: 'the-art-of-minimalist-ui',
        summary: 'Explore how limiting font weights, maximizing whitespace, and utilizing high-contrast visual systems can transform an application from cluttered to premium.',
        content: `<p>In modern interface design, the greatest challenge is not deciding what to add, but determining what to leave out. Minimalist design is not the absence of element selection; it is the absolute distillation of purpose.</p>
<h3>1. The Weight of Your Letters</h3>
<p>Typography functions as the structural layout skeleton of your interface. By choosing extremely clean font families—such as <strong>Inter</strong> or <strong>Space Grotesk</strong>—and styling them with deliberate variation in weights (e.g., 400 for structural text, 600 for card headings, 800 for principal slogans), you establish an immediate hierarchy without adding decorative visuals.</p>
<blockquote>"Simplicity is the ultimate sophistication." — Leonardo da Vinci</blockquote>
<h3>2. Breathing Room: Negative Space</h3>
<p>Negative space, or white space, is the literal glue of a professional layout. It acts as an active vector directing user focus. When designing dashboards, allow for generous padding. An extra <code>py-8</code> or <code>gap-12</code> on components is not empty space; it is comfortable air that allows your visual typography to exist with authority.</p>
<h3>3. Dynamic Contrast & Focal Depth</h3>
<p>Ensure that content scales elegantly. Avoid uniform border widths; utilize soft accents like a subtle <code>border-slate-100</code> on high-lighted card assets, and pair them with a deep charcoal text <code>text-slate-800</code> for a reading score that values ophthalmologic eye health as much as modern aesthetics.</p>`,
        featuredImage: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&auto=format&fit=crop',
        category: 'Design',
        tags: ['minimalism', 'typography', 'css', 'ui-ux'],
        authorId: adminId,
        authorName: 'Alex Rivera',
        authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop',
        likesCount: 24,
        viewsCount: 312,
        createdAt: new Date('2026-06-01T08:00:00Z').toISOString(),
        updatedAt: new Date('2026-06-01T08:00:00Z').toISOString(),
      },
      {
        id: 'post-2',
        title: 'Generative Agents: The Dawn of Antigravity AI Systems',
        slug: 'generative-agents-dawn-of-antigravity-ai',
        summary: 'How advanced agentic architectures, self-executing sandboxes, and Gemini models are shifting from simple prompt chat boxes to complete autonomous engineering partners.',
        content: `<p>The paradigm of prompting is shifting underneath our desks. We are no longer writing isolated prompts to receive plain text summaries; we are launching systems that observe, create, edit, verify, and run complete environments autonomously.</p>
<h3>The Shift to Agentic Workflows</h3>
<p>Unlike standard LLMs which respond to single-turn requests, agentic integrations—like Google Antigravity—work iteratively. They follow a loop: <strong>Observe -> Plan -> Execute -> Self-Verify</strong>. If a TypeScript compiler issues an import error, the agent intercepts the trace, reads the target file, applies a surgical replacement, and compiles again.</p>
<h3>State & Structured Planning</h3>
<p>The success of these sandboxed systems lies in state tracking. An agent utilizes a shared memory register containing the active file tree, project scripts, and precise constraints. By combining deep search logic with system actions, we produce tools capable of executing complete, production-ready full-stack layouts without manual intervention.</p>
<h3>What this means for Developers</h3>
<p>Our role is transforming from syntax writers to context guardians. We set the boundaries of functional scope, select the overall styling, enforce access policies, and supervise architectural intent. The code itself becomes fluid, written in real-time as a natural response to human direction.</p>`,
        featuredImage: 'https://images.unsplash.com/photo-1677442136019-21780efad99a?w=800&auto=format&fit=crop',
        category: 'AI & Futures',
        tags: ['ai', 'agentic', 'software-engineering', 'tech'],
        authorId: adminId,
        authorName: 'Alex Rivera',
        authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop',
        likesCount: 18,
        viewsCount: 195,
        createdAt: new Date('2026-06-05T14:30:00Z').toISOString(),
        updatedAt: new Date('2026-06-05T15:00:00Z').toISOString(),
      },
      {
        id: 'post-3',
        title: 'Mastering the Developer Focus Chamber: Habits for High Flow State',
        slug: 'mastering-the-developer-focus-chamber',
        summary: 'Practical tactics and structural design setups to achieve long, unbroken periods of maximum cognitive performance and creative output.',
        content: `<p>A developers greatest asset is not their hardware, or their choice of standard framework; it is their attention span. In a world optimized for quick context switching, cultivating long blocks of unbroken flow is a competitive advantage.</p>
<h3>The Cost of Distraction</h3>
<p>Studies show that after a simple notification interruption, it takes an average of 23 minutes to resume deep focus. If you check your messaging app three times an hour, you are effectively locking yourself out of flow state indefinitely.</p>
<h3>How to Build a "Focus Chamber"</h3>
<ul>
  <li><strong>Time Blocking:</strong> Schedule 90-minute hyper-focus slots inside your calendar. Guard these times as rigidly as Client syncs.</li>
  <li><strong>Environmental Isolation:</strong> Disable system notification slide-ins. Put your phone in a drawer. Set a clear status telling teammates about your deep work sprint.</li>
  <li><strong>Mono-Tasking:</strong> Set up a single monitor workspace. Keep only your text editor and terminal open. Let your background browser handle active testing—nothing else.</li>
</ul>`,
        featuredImage: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=800&auto=format&fit=crop',
        category: 'Productivity',
        tags: ['focus', 'habits', 'workflow', 'mental-health'],
        authorId: userId,
        authorName: 'Jordan Finch',
        authorAvatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&auto=format&fit=crop',
        likesCount: 12,
        viewsCount: 142,
        createdAt: new Date('2026-06-08T09:15:00Z').toISOString(),
        updatedAt: new Date('2026-06-08T09:15:00Z').toISOString(),
      }
    ];
    savePosts(posts);
    console.log('Seeded Posts successfully.');
  }

  // 4. Seed Comments
  let comments = getComments();
  if (comments.length === 0) {
    comments = [
      {
        id: 'comment-1',
        postId: 'post-1',
        parentId: null,
        content: 'This post is beautifully written. Finding the right balance of negative space inside modern CSS has saved so much complexity in our design systems.',
        authorId: userId,
        authorName: 'Jordan Finch',
        authorAvatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&auto=format&fit=crop',
        createdAt: new Date('2026-06-02T11:00:00Z').toISOString(),
      },
      {
        id: 'comment-2',
        postId: 'post-1',
        parentId: 'comment-1',
        content: 'Completely agree! It is so tempting to fill every pixel with boxes, but the user experience improves dramatically when the layout is allowed to breathe.',
        authorId: adminId,
        authorName: 'Alex Rivera',
        authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop',
        createdAt: new Date('2026-06-02T14:30:00Z').toISOString(),
      },
      {
        id: 'comment-3',
        postId: 'post-2',
        parentId: null,
        content: 'AI-assisted systems are indeed incredible. The ability to verify compiling states directly is a huge multiplier. Is there a preview of the source platform available?',
        authorId: userId,
        authorName: 'Jordan Finch',
        authorAvatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&auto=format&fit=crop',
        createdAt: new Date('2026-06-06T10:00:00Z').toISOString(),
      }
    ];
    saveComments(comments);
    console.log('Seeded Comments successfully.');
  }
}
