"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="light"
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast: "border border-border bg-card text-foreground shadow-md",
          description: "text-muted-foreground",
          error: "border-red-200 bg-red-50 text-red-900",
          warning: "border-amber-200 bg-amber-50 text-amber-900",
          success: "border-emerald-200 bg-emerald-50 text-emerald-900",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
