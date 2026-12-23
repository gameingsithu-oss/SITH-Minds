export interface Room {
  id: string;
  name: string;
  desc: string;
  moodLabel: string;
  profileImage?: string;
  coverImage?: string;
  ownerUserId?: string;
  isCustom: boolean;
}

export interface Reply {
  id: string;
  post_id: string;
  content: string;
  mediaUrl?: string | null;
  created_at: string;
}

export interface Post {
  id: string;
  roomId: string;
  content: string;
  photoUrl?: string | null;
  videoUrl?: string | null;
  views: number;
  greatCount: number;
  reports: number;
  created_at: string;
  replies: Reply[];
}

export type NavTab = 'home' | 'top' | 'rooms' | 'minds' | 'me';
