import { serve } from "bun";
import { execSync } from "child_process";
import path from "path";
import fs from "fs";

const DATA_PATH = path.join(import.meta.dir, "data");
const PYTHON_SERVER = "http://localhost:3030";

// Check if Python server is running
let pythonServerAvailable = false;
async function checkPythonServer(): Promise<boolean> {
  try {
    const res = await fetch(PYTHON_SERVER, { signal: AbortSignal.timeout(2000) });
    const data = await res.json();
    return data.status === "ok" && data.models_loaded === true;
  } catch {
    return false;
  }
}

// Initialize check
checkPythonServer().then(available => {
  pythonServerAvailable = available;
  if (available) {
    console.log("Python prediction server detected - using fast HTTP mode");
  } else {
    console.log("Python prediction server not found - using subprocess fallback");
  }
});

serve({
  port: 3031,
  async fetch(req) {
    const url = new URL(req.url);

    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json",
    };

    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    // Serve viz JSON data
    if (url.pathname.startsWith("/api/data/")) {
      const name = url.pathname.split("/api/data/")[1];
      const filePath = path.join(DATA_PATH, "viz", `${name}.json`);
      try {
        const data = fs.readFileSync(filePath, "utf-8");
        return new Response(data, { headers });
      } catch {
        return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers });
      }
    }

    // Proxy prediction requests - try Python HTTP server first, fall back to subprocess
    if (url.pathname === "/api/predict/supervised" && req.method === "POST") {
      try {
        const body = await req.json();
        
        // Try fast HTTP server first
        if (pythonServerAvailable) {
          try {
            const res = await fetch(`${PYTHON_SERVER}/supervised`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
              signal: AbortSignal.timeout(15000),
            });
            const result = await res.json();
            return new Response(JSON.stringify(result), { headers });
          } catch {
            pythonServerAvailable = false; // Mark as unavailable
          }
        }
        
        // Fallback: subprocess
        const result = execSync(
          `python3 "${path.join(import.meta.dir, "predict.py")}" supervised`,
          { input: JSON.stringify(body), timeout: 30000, encoding: "utf-8" }
        );
        return new Response(result, { headers });
      } catch (e: any) {
        return new Response(JSON.stringify({ error: e.message }), { status: 500, headers });
      }
    }

    if (url.pathname === "/api/predict/unsupervised" && req.method === "POST") {
      try {
        const body = await req.json();
        
        if (pythonServerAvailable) {
          try {
            const res = await fetch(`${PYTHON_SERVER}/unsupervised`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
              signal: AbortSignal.timeout(15000),
            });
            const result = await res.json();
            return new Response(JSON.stringify(result), { headers });
          } catch {
            pythonServerAvailable = false;
          }
        }
        
        const result = execSync(
          `python3 "${path.join(import.meta.dir, "predict.py")}" unsupervised`,
          { input: JSON.stringify(body), timeout: 30000, encoding: "utf-8" }
        );
        return new Response(result, { headers });
      } catch (e: any) {
        return new Response(JSON.stringify({ error: e.message }), { status: 500, headers });
      }
    }

    if (url.pathname === "/api/feature-importance") {
      try {
        if (pythonServerAvailable) {
          try {
            const res = await fetch(`${PYTHON_SERVER}/feature-importance`, {
              signal: AbortSignal.timeout(15000),
            });
            const result = await res.json();
            return new Response(JSON.stringify(result), { headers });
          } catch {
            pythonServerAvailable = false;
          }
        }
        
        const result = execSync(
          `python3 "${path.join(import.meta.dir, "predict.py")}" feature_importance`,
          { timeout: 30000, encoding: "utf-8" }
        );
        return new Response(result, { headers });
      } catch (e: any) {
        return new Response(JSON.stringify({ error: e.message }), { status: 500, headers });
      }
    }

    if (url.pathname === "/health") {
      return new Response(JSON.stringify({ status: "ok", pythonServer: pythonServerAvailable }), { headers });
    }

    return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers });
  },
});

console.log("ML Service running on port 3031");
