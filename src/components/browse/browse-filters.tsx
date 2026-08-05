"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { CATEGORIES, US_STATES } from "@/lib/categories";

export function BrowseFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const category = params.get("category") ?? "";
  const city = params.get("city") ?? "";
  const state = params.get("state") ?? "";
  const type = params.get("type") ?? "";

  const update = useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(params.toString());
      if (value && value !== "all") next.set(key, value);
      else next.delete(key);
      startTransition(() => {
        router.push(`/browse?${next.toString()}`);
      });
    },
    [params, router]
  );

  function clearAll() {
    startTransition(() => router.push("/browse"));
  }

  return (
    <form
      className="grid gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-5"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const next = new URLSearchParams();
        for (const key of ["category", "city", "state", "type"] as const) {
          const v = String(fd.get(key) ?? "").trim();
          if (v && v !== "all") next.set(key, v);
        }
        startTransition(() => router.push(`/browse?${next.toString()}`));
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="category">Category</Label>
        <Select
          value={category || "all"}
          onValueChange={(v) => update("category", v)}
        >
          <SelectTrigger id="category">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input type="hidden" name="category" value={category || "all"} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="city">City</Label>
        <Input
          id="city"
          name="city"
          defaultValue={city}
          placeholder="e.g. Atlanta"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="state">State</Label>
        <Select
          value={state || "all"}
          onValueChange={(v) => update("state", v)}
        >
          <SelectTrigger id="state">
            <SelectValue placeholder="Any state" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any state</SelectItem>
            {US_STATES.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input type="hidden" name="state" value={state || "all"} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="type">Type</Label>
        <Select value={type || "all"} onValueChange={(v) => update("type", v)}>
          <SelectTrigger id="type">
            <SelectValue placeholder="Rent or sale" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Rent & sale</SelectItem>
            <SelectItem value="rent">For rent</SelectItem>
            <SelectItem value="sale">For sale</SelectItem>
          </SelectContent>
        </Select>
        <input type="hidden" name="type" value={type || "all"} />
      </div>

      <div className="flex items-end gap-2">
        <Button type="submit" className="flex-1" disabled={pending}>
          {pending ? "Filtering…" : "Apply"}
        </Button>
        <Button type="button" variant="outline" onClick={clearAll}>
          Clear
        </Button>
      </div>
    </form>
  );
}
