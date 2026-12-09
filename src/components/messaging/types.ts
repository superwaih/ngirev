export type ConversationKind = 'direct' | 'group';
export type MessageStatus = 'sent' | 'delivered' | 'read' | 'failed';

export interface MessagingUser {
  id: string | number;
  name: string;
  role?: string;
  geography?: string;
  initials?: string;
  online?: boolean;
}

export interface MessagingMessage {
  id: string | number;
  conversationId?: string | number;
  senderId: string | number;
  senderName?: string;
  body?: string;
  createdAt: string;
  status?: MessageStatus;
  replyTo?: { id: string | number; body?: string; senderName?: string };
  reactions?: Record<string, number>;
  attachment?: { name: string; url?: string; type?: string };
}

export interface MessagingConversation {
  id: string | number;
  title: string;
  kind: ConversationKind;
  geography?: string;
  members: MessagingUser[];
  lastMessage?: MessagingMessage;
  unreadCount: number;
  updatedAt?: string;
  online?: boolean;
}

export interface BootstrapPayload {
  conversations: MessagingConversation[];
  currentUser: MessagingUser;
  eligibleUsers?: MessagingUser[];
  realtimeUrl?: string;
  socketUrl?: string;
  broadcasts?: Array<{
    id: string;
    title: string;
    body: string;
    createdAt?: string;
    deliveredAt?: string;
  }>;
}