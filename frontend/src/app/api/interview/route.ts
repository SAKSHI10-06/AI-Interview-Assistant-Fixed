import { NextRequest } from "next/server";

// Backend URL can be provided as a full path or base URL via env vars. Support both NEXT_PUBLIC and server-only env names.
const backendEnv = process.env.FASTAPI_BACKEND_URL || process.env.NEXT_PUBLIC_FASTAPI_BACKEND_URL || "http://127.0.0.1:8001";
const FASTAPI_BACKEND_URL = backendEnv.endsWith("/api/interview")
  ? backendEnv
  : backendEnv.replace(/\/+$/, "") + "/api/interview";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId } = body;

    if (!sessionId || typeof sessionId !== "string") {
      return Response.json(
        { error: "Missing or invalid sessionId" },
        { status: 400 }
      );
    }

    // Proxy request payload to FastAPI Python Backend
    const fastApiRes = await fetch(FASTAPI_BACKEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    if (fastApiRes.ok) {
      const data = await fastApiRes.json();
      return Response.json(data);
    } else {
      const errText = await fastApiRes.text();
      console.error("[Proxy Error] FastAPI returned:", fastApiRes.status, errText);
      return Response.json(
        { error: `Backend service error: ${fastApiRes.status}` },
        { status: fastApiRes.status }
      );
    }
  } catch (err: any) {
    console.error("Interview API error connecting to FastAPI backend:", err);
    return Response.json(
      { error: `FastAPI Backend is unreachable. Please ensure FASTAPI_BACKEND_URL is set and the backend is reachable at ${FASTAPI_BACKEND_URL}` },
      { status: 500 }
    );
  }
}
