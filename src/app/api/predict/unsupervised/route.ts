import { NextRequest, NextResponse } from "next/server";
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

interface UnsupervisedInput {
  [key: string]: number | string;
}

function fetchFromMLServer(path: string, body?: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const options: http.RequestOptions = {
      hostname: "127.0.0.1",
      port: ML_SERVER_PORT,
      path,
      method: body ? "POST" : "GET",
      timeout: 10000,
      headers: body ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) } : {},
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
    if (body) req.write(body);
    req.end();
  });
}

export async function POST(request: NextRequest) {
  try {
    const body: UnsupervisedInput = await request.json();
    const jsonInput = JSON.stringify(body);

    // Try the persistent Python server first
    try {
      const data = await fetchFromMLServer("/unsupervised", jsonInput);
      const result = JSON.parse(data);
      return NextResponse.json(result, {
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    } catch {
      console.log("[API /predict/unsupervised] ML server not available, using execSync fallback");
    }

    // Fallback: Execute the Python prediction script via stdin
    const output = execSync(`python3 "${PREDICT_SCRIPT}" unsupervised`, {
      encoding: "utf-8",
      timeout: 30000,
      maxBuffer: 1024 * 1024,
      input: jsonInput,
    }).trim();

    const result = JSON.parse(output);

    return NextResponse.json(result, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  } catch (error: unknown) {
    console.error("[API /predict/unsupervised] Error:", error);

    let errorMessage = "Unsupervised prediction failed";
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
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
