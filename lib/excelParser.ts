import * as XLSX from "xlsx";
import { AtarimDataModel, InvestorChecklistItem, MONTHS, PayrollPerson, PLRow, RawSheetRow } from "@/types/atarim";

const toNumber = (value: unknown): number => {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed || trimmed === "-") return 0;
    const isParenNegative = /^\(.*\)$/.test(trimmed);
    const cleaned = trimmed.replace(/[£,%\s,]/g, "").replace(/[()]/g, "");
    const parsed = Number(cleaned);
    if (!Number.isFinite(parsed)) return 0;
    return isParenNegative ? -parsed : parsed;
  }
  return 0;
};

const readMatrix = (sheet?: XLSX.WorkSheet): (string | number | null)[][] => {
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, { header: 1, defval: null });
};

const normalizeLabel = (value: string | number | null | undefined) => String(value ?? "").replace(/\s+/g, " ").trim();
const isMonthLabel = (label: string) => /^[A-Za-z]{3}-\d{2}$/.test(label);
const detectMonths = (headerRow: (string | number | null)[] | undefined): string[] => {
  if (!headerRow) return [...MONTHS];
  const detected: string[] = [];
  for (let i = 1; i < headerRow.length; i += 1) {
    const label = normalizeLabel(headerRow[i]);
    if (isMonthLabel(label)) {
      detected.push(label);
      continue;
    }
    if (detected.length > 0) break;
  }
  return detected.length > 0 ? detected : [...MONTHS];
};

const parseStatementRowsFromMatrix = (rows: (string | number | null)[][], months: string[]): PLRow[] => {
  const parsed: PLRow[] = [];
  let currentSection = "General";

  for (let i = 4; i < rows.length; i += 1) {
    const row = rows[i];
    const label = normalizeLabel(row?.[0]);
    if (!label) continue;

    const lower = label.toLowerCase();
    const isSection = lower.startsWith("revenue") || lower.startsWith("cost of revenue") || lower.startsWith("gross profit") || lower.startsWith("operating expenses") || lower.startsWith("ebitda") || lower.startsWith("below the line") || lower.startsWith("net profit");
    if (isSection && months.every((_, idx) => toNumber(row?.[idx + 1]) === 0)) {
      currentSection = label;
      continue;
    }

    const monthly = Object.fromEntries(months.map((month, idx) => [month, toNumber(row?.[idx + 1])])) as PLRow["monthly"];
    parsed.push({
      section: currentSection,
      label,
      monthly,
      isSubtotal: lower.startsWith("total ") || lower.includes("total operating"),
      isHighlight:
        lower.startsWith("gross profit") ||
        lower === "ebitda" ||
        lower.startsWith("net profit"),
      isMargin: lower.includes("margin %"),
      lateMonth: lower.includes("payroll") && months.includes("Dec-25") ? "Dec-25" : undefined,
    });
  }

  return parsed;
};

const parsePayrollRows = (rows: RawSheetRow[], months: string[]): PayrollPerson[] =>
  rows
    .map((row) => {
      const typeLabel = String(row.Type ?? row.type ?? "");
      const monthly = Object.fromEntries(months.map((m) => [m, toNumber(row[m])])) as PayrollPerson["monthly"];
      const monthlyValues = months.map((m) => Number(monthly[m] ?? 0)).filter((v) => v > 0);
      const inferredRate = monthlyValues.length > 0 ? monthlyValues[0] : 0;

      return {
        name: String(row.Name ?? row.name ?? ""),
        role: String(row.Role ?? row.role ?? ""),
        location:
          row.Location
            ? String(row.Location)
            : typeLabel.includes(" - ")
              ? typeLabel.split(" - ").slice(1).join(" - ").trim()
              : undefined,
        monthlyRate: toNumber(row["Monthly Rate"] ?? row.Monthly ?? row.monthly ?? inferredRate),
        monthly,
      };
    })
    .filter((row) => {
      const name = row.name.toLowerCase();
      return !!row.name && !name.startsWith("total") && !name.startsWith("note:");
    });

export const parseAtarimWorkbook = (arrayBuffer: ArrayBuffer): AtarimDataModel => {
  const workbook = XLSX.read(arrayBuffer, { type: "array" });
  const assumptionMatrix = readMatrix(workbook.Sheets["Assumptions"]);
  const plMatrix = readMatrix(workbook.Sheets["P&L"]);
  const saasMatrix = readMatrix(workbook.Sheets["SaaS Metrics"]);
  const cashMatrix = readMatrix(workbook.Sheets["Cash Flow"]);
  const payrollMatrix = readMatrix(workbook.Sheets["Payroll Detail"]);
  const investorMatrix = readMatrix(workbook.Sheets["Investor Summary"]);
  const detectedMonths = detectMonths(saasMatrix[2] ?? plMatrix[2] ?? cashMatrix[2]);

  const assumptions: RawSheetRow[] = assumptionMatrix.slice(4).map((row) => ({
    Assumption: normalizeLabel(row[0]),
    Value: row[1],
    Unit: row[2],
    Source: row[3],
    Notes: row[4],
    Impact: row[5],
  }));

  const plRows = parseStatementRowsFromMatrix(plMatrix, detectedMonths);
  const cashFlow = parseStatementRowsFromMatrix(cashMatrix, detectedMonths);

  const saasMetrics: RawSheetRow[] = saasMatrix.slice(4).map((row) => {
    const metric: RawSheetRow = { Metric: normalizeLabel(row[0]) };
    detectedMonths.forEach((month, idx) => {
      metric[month] = row[idx + 1];
    });
    metric.Benchmark = row[detectedMonths.length + 2];
    return metric;
  });

  const payrollRows: RawSheetRow[] = payrollMatrix.slice(3).map((row) => {
    const payrollRow: RawSheetRow = {
      Name: normalizeLabel(row[0]),
      Role: normalizeLabel(row[1]),
      Type: normalizeLabel(row[2]),
    };
    detectedMonths.forEach((month, idx) => {
      payrollRow[month] = row[idx + 3];
    });
    return payrollRow;
  });

  const investorRows: RawSheetRow[] = investorMatrix.map((row) => ({
    ColA: normalizeLabel(row[0]),
    ColB: row[1],
    ColC: row[2],
    ColD: row[3],
  }));

  const ukEmployees = parsePayrollRows(payrollRows.filter((r) => String(r.Type ?? "").toLowerCase().includes("uk")), detectedMonths);
  const overseasContractors = parsePayrollRows(
    payrollRows.filter((r) => {
      const type = String(r.Type ?? "").toLowerCase();
      return type.includes("overseas") || type.includes("contractor");
    }),
    detectedMonths,
  );
  const checklist: InvestorChecklistItem[] = investorRows
    .filter((r) => {
      const item = String(r.ColA ?? "").toLowerCase();
      const status = String(r.ColB ?? "").toLowerCase();
      if (!item || !status) return false;
      if (item.includes("checklist") || item.includes("business overview") || item.includes("key financial") || item.includes("team")) return false;
      return ["filed", "in preparation", "in progress", "unclaimed", "to be provided", "to be built", "recommended", "to be implemented", "this document"].some((s) =>
        status.includes(s),
      );
    })
    .map((row) => ({
      item: String(row.ColA),
      status: String(row.ColB ?? "In Progress"),
      ownerNotes: String(row.ColC ?? ""),
      critical:
        String(row.ColA ?? "").toLowerCase().includes("runway") ||
        String(row.ColB ?? "").toLowerCase().includes("unclaimed"),
    }));

  return {
    detectedMonths,
    assumptions,
    pl: plRows,
    saasMetrics,
    cashFlow,
    payroll: { ukEmployees, overseasContractors },
    investorSummary: {
      facts: investorRows.filter((r) => String(r.ColA).length > 0 && String(r.ColB ?? "").length > 0),
      checklist,
      criticalFlags: investorRows.filter((r) => String(r.ColA ?? "").toLowerCase().includes("critical")),
    },
  };
};
