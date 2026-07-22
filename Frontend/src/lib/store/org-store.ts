import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: string;
  role: string;
}

interface OrgState {
  organizations: Organization[];
  currentOrgId: string | null;
  setOrganizations: (orgs: Organization[]) => void;
  setCurrentOrgId: (id: string) => void;
}

export const useOrgStore = create<OrgState>()(
  persist(
    (set, get) => ({
      organizations: [],
      currentOrgId: null,
      setOrganizations: (orgs) => {
        const current = get().currentOrgId;
        const stillValid = orgs.some((o) => o.id === current);
        set({
          organizations: orgs,
          currentOrgId: stillValid ? current : (orgs[0]?.id ?? null),
        });
      },
      setCurrentOrgId: (id) => set({ currentOrgId: id }),
    }),
    { name: 'salespilot-org' },
  ),
);