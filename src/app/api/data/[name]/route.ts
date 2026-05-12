import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { join } from "path";

const VALID_NAMES = ["home", "supervised", "unsupervised", "business"] as const;
type VizName = (typeof VALID_NAMES)[number];

const VIZ_DIR = join(process.cwd(), "src", "data", "viz");

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  try {
    const { name } = await params;

    if (!VALID_NAMES.includes(name as VizName)) {
      return NextResponse.json(
        {
          error: `Invalid data name: "${name}". Must be one of: ${VALID_NAMES.join(", ")}`,
        },
        { status: 400 }
      );
    }

    const filePath = join(VIZ_DIR, `${name}.json`);
    const fileContent = await readFile(filePath, "utf-8");
    const data = JSON.parse(fileContent);

    return NextResponse.json(data, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=60",
      },
    });
  } catch (error) {
    console.error("[API /data/[name]] Error reading viz data:", error);
    return NextResponse.json(
      { error: "Failed to load visualization data" },
      { status: 500 }
    );
  }
}
