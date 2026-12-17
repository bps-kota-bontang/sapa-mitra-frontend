export type SKPosition = "ENUMERATION" | "SUPERVISION" | "PROCESSING";
export type SKStaffSource = "PARTNER" | "MANUAL";

export type SKActivityHonorRate = {
  activityId: string;
  activityName: string;
  activityCode: string;
  unit: string;
  position: SKPosition;
  honorRate: number;
};

export type SKHonorRate = SKActivityHonorRate | {
  position: SKPosition;
  unit: string;
  honorRate?: number;
};

export type SKStaff = {
  source: SKStaffSource;
  partnerNik?: string;
  honorRates: SKHonorRate[];
  name: string;
  title: string;
};

export type SKDocument = {
  _id: string;
  number: string;
  date: string | Date;
  mainActivityId: string;
  mainActivityName: string;
  year: number;
  team: string[];
  staff: SKStaff[];
  createdAt?: string;
};
