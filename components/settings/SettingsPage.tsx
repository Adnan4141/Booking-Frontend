"use client";

import { ResourceManagerPanel } from "@/components/dashboard/ResourceManagerPanel";

export function SettingsPage() {
  return (
    <section className="space-y-8 pb-20">
      <ResourceManagerPanel
        initialKind="ALL"
        title="Operational Resource Settings"
        description="Use this protected workspace to manage all resource types, upload local room photography, and keep catalog metadata structured instead of raw JSON."
      />
    </section>
  );
}
