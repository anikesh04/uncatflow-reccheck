"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface DashboardErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function DashboardError({ error, reset }: DashboardErrorProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <Card className="w-full max-w-md border-red-200">
        <CardHeader className="space-y-1.5">
          <div className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="h-5 w-5" />
            <CardTitle>Unable to load workspace</CardTitle>
          </div>
          <CardDescription>
            Verify your Supabase environment variables and confirm the schema
            migration from SCHEMA.md has been executed.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="rounded-md border border-red-100 bg-red-50 px-3 py-2 font-mono text-xs text-red-800 break-words">
            {error.message || "Unexpected database error."}
          </p>
        </CardContent>
        <CardFooter>
          <Button type="button" onClick={reset} size="sm">
            <RotateCcw className="h-3.5 w-3.5" />
            Try Again
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}
