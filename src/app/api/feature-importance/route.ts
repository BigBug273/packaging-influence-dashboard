import { NextResponse } from "next/server";
import { execSync } from "child_process";
import { join } from "path";
import http from "http";

const PREDICT_SCRIPT = join(
  process.cwd(),
  "mini-services",
  "ml-service",
  "predict.py"
);

const ML_SERVER_PORT = 3030;

function fetchFromMLServer(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const options: http.RequestOptions = {
      hostname: "127.0.0.1",
      port: ML_SERVER_PORT,
      path,
      method: "GET",
      timeout: 10000,
    };

    const req = http.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => { data += chunk; });
      res.on("end", () => {
        if (res.statusCode === 200) resolve(data);
        else reject(new Error(`ML server returned ${res.statusCode}`));
      });
    });
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(); reject(new Error("ML server timeout")); });
    req.end();
  });
}

export async function GET() {
  try {
    // Try the persistent Python server first
    try {
      const data = await fetchFromMLServer("/feature-importance");
      const result = JSON.parse(data);
      return NextResponse.json(result, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "public, max-age=300",
        },
      });
    } catch {
      console.log("[API /feature-importance] ML server not available, using execSync fallback");
    }

    // Fallback: Execute the Python prediction script for feature importance
    const output = execSync(
      `python3 "${PREDICT_SCRIPT}" feature_importance`,
      {
        encoding: "utf-8",
        timeout: 30000,
        maxBuffer: 1024 * 1024,
      }
    ).trim();

    const result = JSON.parse(output);

    return NextResponse.json(result, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (error: unknown) {
    console.error("[API /feature-importance] Error:", error);

    let errorMessage = "Feature importance request failed";
    let errorDetails: string | undefined;

    if (error instanceof Error) {
      errorMessage = error.message;
      if ("stderr" in error && typeof (error as { stderr: string }).stderr === "string") {
        errorDetails = (error as { stderr: string }).stderr;
      }
    }

    return NextResponse.json(
      { error: errorMessage, details: errorDetails },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
