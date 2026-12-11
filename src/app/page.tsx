import React from "react";
import { GameShell } from "@/components/GameShell";
import { getServerSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<{ debug?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const [user, params] = await Promise.all([
    getServerSessionUser(),
    searchParams,
  ]);

  const initialDebugSprites = params?.debug === "sprites";

  return (
    <GameShell
      initialUser={user}
      initialDebugSprites={initialDebugSprites}
    />
  );
}
