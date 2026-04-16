import { auth } from "@/auth";
import { ResourceManagerPanel } from "@/components/dashboard/ResourceManagerPanel";

export const dynamic = "force-dynamic";

export default async function AdminResourcesPage() {
  const session = await auth();

  return (
    <div className="min-h-screen bg-[#F6F7F9] px-4 py-10 md:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Admin</p>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Resources</h1>
            <p className="mt-1 text-sm font-medium text-slate-500">
              Signed in as {session?.user?.email ?? "unknown"} ({session?.user?.role ?? "—"}). This screen now uses the
              same functional manager as the dashboard settings workflow.
            </p>
          </div>
        </div>
        <ResourceManagerPanel
          initialKind="ALL"
          title="Admin Resource Manager"
          description="Manage rooms, picnic spots, venues, and local image uploads from one operational workspace."
        />
      </div>
    </div>
  );
}
