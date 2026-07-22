export interface Stage {
  id: string;
  name: string;
  order: number;
  isWon: boolean;
  isLost: boolean;
}

export interface Pipeline {
  id: string;
  name: string;
  isDefault: boolean;
  stages: Stage[];
  createdAt: string;
}

export interface CreateStageInput {
  name: string;
  order: number;
  isWon?: boolean;
  isLost?: boolean;
}

export type UpdateStageInput = Partial<CreateStageInput>;