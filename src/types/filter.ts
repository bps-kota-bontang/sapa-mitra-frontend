export type TelecomPackageStatus = "NONE" | "ONE" | "MULTIPLE";

export type Filter = {
  activityIds?: string[];
  period?: string[];
  team?: string[];
  status?: string[];
  safe?: boolean[];
  category?: string[];
  isSpecial?: boolean[];
  hasSpecial?: boolean[];
  telecomPackage?: TelecomPackageStatus[];
  total?: boolean[];
  year?: string[];
  pok?: boolean[];
  mainActivityId?: string[];
  accountNumber?: boolean[];
};

type FilterType = "activity" | "contract" | "output" | "partner";

const initialFilterConfig: Record<FilterType, Partial<Filter>> = {
  contract: {
    team: [],
    period: [],
    status: [],
    safe: [],
    total: [],
    hasSpecial: [],
    telecomPackage: [],
  },
  activity: { team: [], category: [], isSpecial: [], mainActivityId: [] },
  output: { year: [] },
  partner: { year: [] },
};

const deepClone = <T>(obj: T): T => {
  return JSON.parse(JSON.stringify(obj));
};

export const createInitialFilter = (type: FilterType): Filter => {
  return deepClone(initialFilterConfig[type]);
};
