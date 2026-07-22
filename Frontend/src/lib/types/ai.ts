export interface AiConversationRef {
  conversationId: string;
}

export interface EmailWriterResult extends AiConversationRef {
  email: string;
}

export interface ProposalResult extends AiConversationRef {
  proposal: string;
}

export interface SalesCoachResult extends AiConversationRef {
  advice: string;
}

export interface MeetingSummaryResult extends AiConversationRef {
  summary: string;
}

export interface ChatResult extends AiConversationRef {
  reply: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}