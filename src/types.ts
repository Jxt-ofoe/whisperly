export type Category = 'Love' | 'School' | 'Secrets' | 'Funny';
export type Mood = 'Happy' | 'Sad' | 'Angry' | 'None';

export interface Reactions {
  [type: string]: number;
}

export interface Confession {
  id: string;
  text: string;
  category: Category;
  mood?: Mood;
  createdAt: number;
  reactions: Reactions;
  userReaction?: string | null;
  replyCount?: number;
  replies?: Reply[];
  reportCount: number;
  isHidden: boolean;
  authorId: string;
}

export interface Reply {
  id: string;
  text: string;
  authorId: string;
  createdAt: number;
}

export interface UserProfile {
  uid: string;
  createdAt: number;
}
