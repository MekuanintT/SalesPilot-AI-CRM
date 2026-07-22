export interface Deal {
  id: string;
  title: string;
  pipelineId: string;
  stageId: string;
  value: number | string;
  currency: string;
  probability?: number | null;
  status: 'OPEN' | 'WON' | 'LOST';
  leadId?: string | null;
  customerId?: string | null;
  assignedUserId?: string | null;
  customer?: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDealInput {
  title: string;
  pipelineId: string;
  stageId: string;
  value: number;
  currency?: string;
  probability?: number;
  leadId?: string;
  customerId?: string;
  assignedUserId?: string;
}

// Board endpoint response - an array of stage/deals pairs, NOT keyed by stageId
export interface DealBoard {
  stage: { id: string; name: string; order: number; isWon: boolean; isLost: boolean };
  deals: Deal[];
}