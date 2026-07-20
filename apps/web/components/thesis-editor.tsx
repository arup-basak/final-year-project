"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, X } from "lucide-react";
import type { ThesisFields, ThesisStatus } from "@/lib/types";

type ThesisFormValues = {
  sector: string;
  thesis: string;
  thesisBullets: string[];
  targetPrice: string;
  status: ThesisStatus;
  statusReason: string;
  thesisDate: string;
};

function emptyForm(holding?: ThesisFields): ThesisFormValues {
  return {
    sector: holding?.sector ?? "",
    thesis: holding?.thesis ?? "",
    thesisBullets: holding?.thesisBullets?.length ? holding.thesisBullets : [""],
    targetPrice: holding?.targetPrice ? String(holding.targetPrice) : "",
    status: holding?.status ?? "intact",
    statusReason: holding?.statusReason ?? "",
    thesisDate: holding?.thesisDate ?? new Date().toISOString().slice(0, 10),
  };
}

async function saveThesis(ticker: string, values: ThesisFormValues) {
  const res = await fetch("/api/portfolio/thesis", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ticker,
      sector: values.sector || undefined,
      thesis: values.thesis,
      thesisBullets: values.thesisBullets.map((b) => b.trim()).filter(Boolean),
      targetPrice: Number(values.targetPrice),
      status: values.status,
      statusReason: values.statusReason,
      thesisDate: values.thesisDate,
    }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: unknown };
    throw new Error(typeof err.error === "string" ? err.error : "Failed to save thesis");
  }
  return res.json();
}

const inputCls =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-success/40";

export function ThesisEditor({
  ticker,
  holding,
  onDone,
}: {
  ticker: string;
  holding?: ThesisFields;
  onDone: () => void;
}) {
  const [values, setValues] = useState<ThesisFormValues>(() => emptyForm(holding));
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => saveThesis(ticker, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
      onDone();
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate();
      }}
      className="space-y-3"
    >
      <div>
        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">
          Sector
        </label>
        <input
          className={`${inputCls} mt-1`}
          value={values.sector}
          onChange={(e) => setValues((v) => ({ ...v, sector: e.target.value }))}
          placeholder="e.g. Banking"
        />
      </div>

      <div>
        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">
          Thesis
        </label>
        <textarea
          required
          className={`${inputCls} mt-1 h-20 resize-none`}
          value={values.thesis}
          onChange={(e) => setValues((v) => ({ ...v, thesis: e.target.value }))}
          placeholder="Why you hold this position"
        />
      </div>

      <div>
        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">
          Key points
        </label>
        <div className="mt-1 space-y-1.5">
          {values.thesisBullets.map((bullet, i) => (
            <div key={i} className="flex gap-1.5">
              <input
                className={inputCls}
                value={bullet}
                onChange={(e) =>
                  setValues((v) => ({
                    ...v,
                    thesisBullets: v.thesisBullets.map((b, bi) => (bi === i ? e.target.value : b)),
                  }))
                }
              />
              <button
                type="button"
                onClick={() =>
                  setValues((v) => ({
                    ...v,
                    thesisBullets: v.thesisBullets.filter((_, bi) => bi !== i),
                  }))
                }
                className="shrink-0 rounded-lg border border-border px-2 text-muted-foreground hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          {values.thesisBullets.length < 6 && (
            <button
              type="button"
              onClick={() => setValues((v) => ({ ...v, thesisBullets: [...v.thesisBullets, ""] }))}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <Plus className="h-3 w-3" /> Add point
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">
            Target price
          </label>
          <input
            required
            type="number"
            min="0"
            step="0.01"
            className={`${inputCls} mt-1`}
            value={values.targetPrice}
            onChange={(e) => setValues((v) => ({ ...v, targetPrice: e.target.value }))}
          />
        </div>
        <div>
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">
            Status
          </label>
          <select
            className={`${inputCls} mt-1`}
            value={values.status}
            onChange={(e) => setValues((v) => ({ ...v, status: e.target.value as ThesisStatus }))}
          >
            <option value="intact">Intact</option>
            <option value="at-risk">At risk</option>
            <option value="broken">Broken</option>
          </select>
        </div>
      </div>

      <div>
        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">
          Status reason
        </label>
        <textarea
          required
          className={`${inputCls} mt-1 h-16 resize-none`}
          value={values.statusReason}
          onChange={(e) => setValues((v) => ({ ...v, statusReason: e.target.value }))}
          placeholder="What changed, and why the status is what it is"
        />
      </div>

      {mutation.isError && (
        <p className="text-xs text-destructive">{(mutation.error as Error).message}</p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={mutation.isPending}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs font-medium text-success transition-colors hover:bg-success/15 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {mutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Save thesis
        </button>
        <button
          type="button"
          onClick={onDone}
          className="rounded-lg border border-border px-3 py-2 text-xs text-muted-foreground hover:text-foreground"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
