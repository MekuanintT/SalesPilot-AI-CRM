export interface Meeting {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  location?: string | null;
  attendees: string[];
  customerId?: string | null;
  dealId?: string | null;
  customer?: { id: string; name: string } | null;
  deal?: { id: string; title: string } | null;
  createdAt: string;
}

export interface CreateMeetingInput {
  title: string;
  startTime: string;
  endTime: string;
  location?: string;
  attendees?: string[];
  customerId?: string;
  dealId?: string;
}