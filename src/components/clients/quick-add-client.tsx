"use client";

import { useState, useTransition } from "react";
import { addDays, format } from "date-fns";
import { Plus } from "lucide-react";
import { createClientAction } from "@/lib/actions/clients";
import { Button, type ButtonProps } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const SOURCES = ["LINKEDIN", "INSTAGRAM", "EMAIL", "REFERRAL", "OTHER"] as const;
const defaultFollowUp = format(addDays(new Date(), 3), "yyyy-MM-dd");

const selectClass =
  "flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus-visible:border-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/20";

type QuickAddClientProps = {
  className?: string;
  size?: ButtonProps["size"];
};

export function QuickAddClient({ className, size = "default" }: QuickAddClientProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await createClientAction(formData);
      if (result?.error) {
        setError(result.error);
        return;
      }
      setOpen(false);
      (e.target as HTMLFormElement).reset();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          size={size}
          className={cn(
            "shadow-md shadow-indigo-600/25 ring-1 ring-indigo-600/10",
            className,
          )}
        >
          <Plus className="h-4 w-4" />
          Add lead
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a new lead</DialogTitle>
          <DialogDescription>
            Takes about 30 seconds. You can fill in more details later.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name *</Label>
            <Input id="name" name="name" required placeholder="Client name" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="service">Service</Label>
              <Input id="service" name="service" placeholder="Website redesign" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="expectedValue">Expected value (₹)</Label>
              <Input
                id="expectedValue"
                name="expectedValue"
                type="number"
                min="0"
                placeholder="50000"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="source">Source</Label>
              <select id="source" name="source" className={selectClass} defaultValue="">
                <option value="">Select source</option>
                {SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {source.charAt(0) + source.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="nextFollowUp">Next follow-up</Label>
              <Input
                id="nextFollowUp"
                name="nextFollowUp"
                type="date"
                defaultValue={defaultFollowUp}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" placeholder="client@email.com" />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Adding..." : "Add lead"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
