"use client";

import { ChevronDown, Download, Share } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { drawCard, fontsReady, type Look, LOOKS, type Shape, SHAPES } from "@/lib/card-canvas";
import { type Card, cardsFor, describeCard } from "@/lib/cards";
import type { Data } from "@/lib/data";
import { download } from "@/lib/export";
import { report } from "@/lib/report";
import { neverChanges } from "@/lib/use-media";
import { Modal } from "./ui";

const KINDS: Record<Card["kind"], string> = { week: "Week", month: "Month", streak: "Streak", milestone: "Milestone" };

function Choice<Value extends string>({ legend, options, value, onChange }: { legend: string; options: [Value, string][]; value: Value; onChange: (value: Value) => void }) {
  return (
    <fieldset>
      <legend className="field-label max-md:sr-only">{legend}</legend>
      <div className="flex gap-2">
        {options.map(([option, label]) => (
          <label key={option} className="chip flex-auto px-0">
            <input type="radio" name={legend} className="sr-only" checked={option === value} onChange={() => onChange(option)} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const entries = <Key extends string, Value>(record: Record<Key, Value>) => Object.entries(record) as [Key, Value][];

/** Most phones can hand a picture to another app; many computers can't. */
const canShare = () => Boolean(navigator.canShare?.({ files: [new File([], "card.png", { type: "image/png" })] }));

/** Picks a card, shows it, and hands it to another app or saves it as a picture. It is drawn here, so nothing is uploaded. */
export function ShareDialog({ skills, sessions, today, onClose }: Data & { today: string; onClose: () => void }) {
  const cards = useMemo(() => cardsFor({ skills, sessions }, today), [skills, sessions, today]);
  const [id, setId] = useState(cards[0]?.id);
  const [look, setLook] = useState<Look>("light");
  const [shape, setShape] = useState<Shape>("square");
  const [problem, setProblem] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const shares = useSyncExternalStore(neverChanges, canShare, () => false);
  const card = cards.find((c) => c.id === id) ?? cards[0];

  useEffect(() => {
    if (!card || !canvas.current) return;
    const target = canvas.current;
    let current = true;
    const draw = () => current && drawCard(target, card, look, shape);
    draw();
    fontsReady().then(draw, () => {}); // drawn already, in a stand-in font
    return () => {
      current = false;
    };
  }, [card, look, shape]);

  if (!card) return null;

  async function send(how: "share" | "download") {
    setProblem("");
    try {
      const blob = await new Promise<Blob | null>((done) => canvas.current!.toBlob(done, "image/png"));
      if (!blob) throw new Error("The canvas gave no picture");
      const file = new File([blob], `${card.kind}-${shape}.png`, { type: "image/png" });
      if (how === "share") await navigator.share({ files: [file] });
      else download(file);
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "AbortError") return; // closed without picking an app
      report(cause, `${how} a card`);
      setProblem("That didn't work. Try again.");
    }
  }

  const same = cards.filter((c) => c.kind === card.kind); // several skills can reach a milestone
  const ratio = SHAPES[shape].width / SHAPES[shape].height;
  const kinds = entries(KINDS).filter(([kind]) => cards.some((c) => c.kind === kind));

  return (
    <Modal title="Share your progress" onClose={onClose} wide>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_18rem] md:gap-6">
        {/* the same size for every card, so the controls stay put */}
        <div className="flex h-(--box) items-center justify-center rounded-xl bg-rest p-(--pad) [--box:clamp(10rem,92dvh-26rem,20rem)] [--pad:0.75rem] md:[--box:26rem] md:[--pad:1.25rem]">
          {/* sized from the box's height: iPhones ignore max-height on a canvas until the page next changes */}
          <canvas
            ref={canvas}
            role="img"
            aria-label={describeCard(card)}
            style={{ aspectRatio: ratio, width: `min(100%, (var(--box) - 2 * var(--pad)) * ${ratio})` }}
            className="rounded-lg shadow-md"
          />
        </div>

        <div className="flex flex-col gap-3 md:gap-4">
          <Choice legend="Card" options={kinds} value={card.kind} onChange={(kind) => setId(cards.find((c) => c.kind === kind)!.id)} />
          {same.length > 1 && <div className="relative">
            <select aria-label="Skill" value={card.id} onChange={(event) => setId(event.target.value)} className="field appearance-none truncate pr-10">
              {same.map((c) => <option key={c.id} value={c.id}>{c.big} {c.caption}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-text-secondary" aria-hidden />
          </div>}
          <Choice legend="Look" options={entries(LOOKS)} value={look} onChange={setLook} />
          <Choice legend="Shape" options={entries(SHAPES).map(([key, { label }]) => [key, label])} value={shape} onChange={setShape} />
          <div className="mt-auto flex gap-2">
            {shares && (
              <button type="button" className="btn btn-primary btn-lg flex-1" onClick={() => send("share")}>
                <Share className="size-4" aria-hidden /> Share
              </button>
            )}
            <button type="button" className={`btn btn-lg flex-1 ${shares ? "btn-quiet" : "btn-primary"}`} onClick={() => send("download")}>
              <Download className="size-4" aria-hidden /> Download
            </button>
          </div>
          <p role="alert" className="text-sm text-error empty:hidden">{problem}</p>
        </div>
      </div>
    </Modal>
  );
}
