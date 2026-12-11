import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

async function handleAuthRequest(
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH",
  request: Request,
  context: RouteContext
): Promise<Response> {
  const auth = getAuth();
  if (!auth) {
    return NextResponse.json(
      { error: "Authentication service is not configured in this environment." },
      { status: 503 }
    );
  }
  const handlers = auth.handler();
  return handlers[method](request, context);
}

export async function GET(request: Request, context: RouteContext) {
  return handleAuthRequest("GET", request, context);
}

export async function POST(request: Request, context: RouteContext) {
  return handleAuthRequest("POST", request, context);
}

export async function PUT(request: Request, context: RouteContext) {
  return handleAuthRequest("PUT", request, context);
}

export async function DELETE(request: Request, context: RouteContext) {
  return handleAuthRequest("DELETE", request, context);
}

export async function PATCH(request: Request, context: RouteContext) {
  return handleAuthRequest("PATCH", request, context);
}
