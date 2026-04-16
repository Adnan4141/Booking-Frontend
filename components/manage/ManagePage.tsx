"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ResourceManagerPanel } from "@/components/dashboard/ResourceManagerPanel";
import { cn } from "@/lib/utils";

type ManageTab = "rooms" | "picnic" | "party" | "resort";

const MANAGE_TAB_CONFIG: Record<
  ManageTab,
  {
    label: string;
    initialKind: "ROOM" | "PICNIC_SPOT" | "PARTY_VENUE" | "RESORT_VENUE";
    title: string;
    description: string;
  }
> = {
  rooms: {
    label: "Rooms",
    initialKind: "ROOM",
    title: "Manage Rooms",
    description:
      "Create and update room inventory, pricing, metadata, and local image assets.",
  },
  picnic: {
    label: "Picnic Spots",
    initialKind: "PICNIC_SPOT",
    title: "Manage Picnic Spots",
    description:
      "Manage outdoor retreat listings, capacity labels, visibility, and media.",
  },
  party: {
    label: "Party Venues",
    initialKind: "PARTY_VENUE",
    title: "Manage Party Venues",
    description:
      "Control venue content, event pricing, and presentation metadata.",
  },
  resort: {
    label: "Resort Venues",
    initialKind: "RESORT_VENUE",
    title: "Manage Resort Venues",
    description:
      "Manage resort venue inventory, slot pricing, visibility, and media assets.",
  },
};

export function ManagePage() {
  const [manageTab, setManageTab] = useState<ManageTab>("rooms");
  const activeManageTab = MANAGE_TAB_CONFIG[manageTab];

  useEffect(() => {
    const syncTab = () => {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      const nextTab: ManageTab =
        tabParam === "picnic" || tabParam === "party" || tabParam === "resort"
          ? tabParam
          : "rooms";
      setManageTab(nextTab);
    };

    syncTab();
    window.addEventListener("popstate", syncTab);
    return () => window.removeEventListener("popstate", syncTab);
  }, []);

  return (
    <section className="space-y-8 pb-20">
      <div className="flex flex-wrap gap-3">
        {(Object.keys(MANAGE_TAB_CONFIG) as ManageTab[]).map((tabKey) => {
          const tab = MANAGE_TAB_CONFIG[tabKey];
          const active = manageTab === tabKey;
          return (
            <Link
              key={tabKey}
              href={`/manage?tab=${tabKey}`}
              onClick={() => setManageTab(tabKey)}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-black uppercase tracking-widest transition",
                active
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
      <ResourceManagerPanel
        key={manageTab}
        initialKind={activeManageTab.initialKind}
        title={activeManageTab.title}
        description={activeManageTab.description}
      />
    </section>
  );
}
