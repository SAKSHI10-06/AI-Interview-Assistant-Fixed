import { NextRequest } from "next/server";

const FASTAPI_BACKEND_URL = process.env.FASTAPI_BACKEND_URL || "http://127.0.0.1:8000/api/interview";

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
      { error: "FastAPI Backend is unreachable. Please make sure uvicorn app:app --port 8000 is running." },
      { status: 500 }
    );
  }
}
