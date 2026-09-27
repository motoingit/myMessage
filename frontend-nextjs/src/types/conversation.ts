import { UserProfile } from './user';
import { Message } from './message';

export interface Conversation {
  id: string;
  participants: string[]; // Clerk IDs
  unreadCounts: Record<string, number>; // clerkId -> count
  lastMessage: Message | null;
  createdAt: string;
  updatedAt: string;
  
  // Client-populated field for UI convenience
  otherParticipant?: UserProfile;
}
