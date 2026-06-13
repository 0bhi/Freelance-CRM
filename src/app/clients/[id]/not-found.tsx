import Link from "next/link";
import { UserX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ClientNotFound() {
  return (
    <div className="flex flex-col items-center py-20 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
        <UserX className="h-6 w-6 text-slate-500" />
      </div>
      <h1 className="text-xl font-semibold text-slate-900">Client not found</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-500">
        This client may have been deleted or the link is incorrect.
      </p>
      <Button asChild className="mt-6">
        <Link href="/pipeline">Back to pipeline</Link>
      </Button>
    </div>
  );
}
