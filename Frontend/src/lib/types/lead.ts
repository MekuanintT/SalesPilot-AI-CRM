export const LEAD_STAGES = [
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'PROPOSAL',
  'NEGOTIATION',
  'WON',
  'LOST',
] as const;
export type LeadStage = (typeof LEAD_STAGES)[number];

export const LEAD_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type LeadPriority = (typeof LEAD_PRIORITIES)[number];

export interface Lead {
  id: string;
  contactId?: string | null;
  companyId?: string | null;
  contact?: { id: string; firstName: string; lastName?: string | null } | null;
  company?: { id: string; name: string } | null;
  dealValue?: number | string | null;
  probability?: number | null;
  source?: string | null;
  stage: LeadStage;
  priority: LeadPriority;
  assignedUserId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLeadInput {
  contactId?: string;
  companyId?: string;
  dealValue?: number;
  probability?: number;
  source?: string;
  stage?: LeadStage;
  priority?: LeadPriority;
  assignedUserId?: string;
}

export type UpdateLeadInput = Partial<CreateLeadInput>;

// Board endpoint response - adjust key casing if your backend differs
export type LeadBoard = Record<LeadStage, Lead[]>;