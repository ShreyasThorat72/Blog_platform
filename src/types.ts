export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  bio?: string;
  avatar?: string;
  bookmarks: string[]; // List of post IDs
  likes: string[]; // List of post IDs
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  content: string;
  summary: string;
  featuredImage?: string;
  category: string; // Category name
  tags: string[];
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  likesCount: number;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  parentId: string | null; // For nested replies
  content: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  createdAt: string;
  replies?: Comment[]; // For frontend tree construction
}

export interface AppStats {
  postsCount: number;
  commentsCount: number;
  usersCount: number;
  viewsCount: number;
  postsByCategory: { category: string; count: number }[];
  commentsOverTime: { date: string; count: number }[];
}

export interface AuthResponse {
  user: Omit<User, 'passwordHash'>;
  token: string;
}
