"use client";

import { Download, RotateCcw, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { migrate, PERSON_COLORS, emptyState, exampleState } from "@/lib/seed";
import { useStore } from "@/lib/store";
import type { State } from "@/lib/types";
import { Btn, Card, SectionTitle, inputCls } from "./ui";

export function Settings() {
  const { state, update, replace } = useStore();
  const file = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState<"" | "example" | "empty">("");
  const [msg, setMsg] = useState("");

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `buck-me-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJson = async (f: File) => {
    try {
      const data = JSON.parse(await f.text()) as State;
      if (!data.persons || !data.costs) throw new Error();
      replace(migrate(data));
      setMsg("Wczytano dane ✓");
    } catch {
      setMsg("To nie wygląda na plik z buck-me.");
    }
  };

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Card>
        <SectionTitle>Osoby</SectionTitle>
        <div className="space-y-3">
          {state.persons.map((p, idx) => (
            <div key={p.id} className="flex items-center gap-3">
              <input
                className="w-12 rounded-full border border-line bg-paper text-center text-xl"
                value={p.emoji}
                onChange={(e) => update((d) => void (d.persons[idx].emoji = e.target.value.slice(0, 2) || p.emoji))}
                aria-label="emotikonka"
              />
              <div className="flex gap-1">
                {PERSON_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => update((d) => void (d.persons[idx].color = c))}
                    className={`size-5 rounded-full ring-offset-2 ring-offset-card ${p.color === c ? "ring-2 ring-ink" : ""}`}
                    style={{ background: c }}
                    aria-label={`kolor ${c}`}
                  />
                ))}
              </div>
              <input className={inputCls} value={p.name} onChange={(e) => update((d) => void (d.persons[idx].name = e.target.value))} />
            </div>
          ))}
          <div className="flex items-center gap-3 border-t border-line pt-3">
            <span className="w-12 text-center text-lg">{state.persons.map((p) => p.emoji).join("")}</span>
            <div className="flex gap-1">
              {["#1f6f4a", ...PERSON_COLORS].map((c) => (
                <button
                  key={c}
                  onClick={() => update((d) => void (d.jointColor = c))}
                  className={`size-5 rounded-full ring-offset-2 ring-offset-card ${state.jointColor === c ? "ring-2 ring-ink" : ""}`}
                  style={{ background: c }}
                  aria-label="kolor wspólny"
                />
              ))}
            </div>
            <span className="text-sm text-muted">Wspólne</span>
          </div>
        </div>
      </Card>

      <Card>
        <SectionTitle>Dane</SectionTitle>
        <p className="mb-4 text-sm text-muted">
          Wszystko zapisuje się automatycznie w tej przeglądarce. Żeby przenieść budżet na drugi telefon/komputer, wyeksportujcie plik i wczytajcie go tam.
        </p>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={exportJson}>
            <Download size={15} /> Eksport JSON
          </Btn>
          <Btn onClick={() => file.current?.click()}>
            <Upload size={15} /> Import JSON
          </Btn>
          <input ref={file} type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
          {confirm === "example" ? (
            <Btn variant="danger" onClick={() => (replace(exampleState()), setConfirm(""), setMsg("Przywrócono przykład"))}>
              Na pewno? Obecne dane znikną
            </Btn>
          ) : (
            <Btn onClick={() => setConfirm("example")}>
              <RotateCcw size={15} /> Dane przykładowe
            </Btn>
          )}
          {confirm === "empty" ? (
            <Btn variant="danger" onClick={() => (replace(emptyState()), setConfirm(""), setMsg("Wyczyszczono"))}>
              Na pewno? Obecne dane znikną
            </Btn>
          ) : (
            <Btn variant="danger" onClick={() => setConfirm("empty")}>
              <Trash2 size={15} /> Zacznij od zera
            </Btn>
          )}
        </div>
        {msg && <p className="mt-3 text-sm text-moss">{msg}</p>}
      </Card>
    </div>
  );
}
