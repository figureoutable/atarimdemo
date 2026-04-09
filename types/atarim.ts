export const MONTHS = ["Oct-25", "Nov-25", "Dec-25", "Jan-26", "Feb-26", "Mar-26"] as const;

export type MonthKey = string;
export type RawSheetRow = Record<string, string | number | boolean | null | undefined>;

export interface KPIValue {
  label: string;
  value: number;
  benchmark?: number;
  delta?: number;
}

export interface PLRow {
  section: string;
  label: string;
  monthly: Record<MonthKey, number>;
  isSubtotal?: boolean;
  isHighlight?: boolean;
  isMargin?: boolean;
  lateMonth?: MonthKey;
}

export interface PayrollPerson {
  name: string;
  role: string;
  location?: string;
  monthlyRate: number;
  monthly: Record<MonthKey, number>;
}

export interface InvestorChecklistItem {
  item: string;
  status: string;
  ownerNotes: string;
  critical?: boolean;
}

export interface AtarimDataModel {
  detectedMonths: MonthKey[];
  assumptions: RawSheetRow[];
  pl: PLRow[];
  saasMetrics: RawSheetRow[];
  cashFlow: PLRow[];
  payroll: {
    ukEmployees: PayrollPerson[];
    overseasContractors: PayrollPerson[];
  };
  investorSummary: {
    facts: RawSheetRow[];
    checklist: InvestorChecklistItem[];
    criticalFlags: RawSheetRow[];
  };
}
