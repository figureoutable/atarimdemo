import { readFile } from "fs/promises";
import { NextResponse } from "next/server";
import { parseAtarimWorkbook } from "@/lib/excelParser";

const DEFAULT_XLSX_PATH = "/Users/joshualee/Downloads/atarim_financial_model.xlsx";

export async function GET() {
  try {
    const file = await readFile(DEFAULT_XLSX_PATH);
    const arrayBuffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
    const data = parseAtarimWorkbook(arrayBuffer);
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    return NextResponse.json(
      { ok: false, message: error instanceof Error ? error.message : "Failed to load default dataset" },
      { status: 500 },
    );
  }
}
