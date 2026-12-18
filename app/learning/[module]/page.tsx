"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import GlobalSearchModal from "@/components/GlobalSearchModal";
import { CURRICULUM, formatMinutes, lessonMinutes } from "@/data/curriculum";
import { benchPresetHref } from "@/data/benchPresets";
import { checkAnswer } from "@/lib/checkpoint";
import { useStoredState } from "@/lib/useStoredState";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle,
  Clock,
  ExternalLink,
  Lightbulb,
  X,
} from "lucide-react";

const STORAGE_KEY = "buildbench.curriculum.v1";
const CHECK_STORAGE_KEY = "buildbench.curriculum.checks.v1";

type ReadMap = Record<string, boolean>;
type CheckRecord = { status: "correct" | "revealed"; attempts: number };
type CheckMap = Record<string, CheckRecord>;

function CheckpointBlock({
  question,
  accepts,
  hint,
  explanation,
  record,
  onResolve,
}: {
  question: string;
  accepts: string[];
  hint?: string;
  explanation: string;
  record?: CheckRecord;
  onResolve: (record: CheckRecord) => void;
}) {
  const [value, setValue] = useState("");
  const [attempts, setAttempts] = useState(record?.attempts ?? 0);
  const [status, setStatus] = useState<"open" | "correct" | "revealed">(
    record ? record.status : "open"
  );
  const [lastWrong, setLastWrong] = useState(false);

  useEffect(() => {
    if (!record) return;
    setStatus(record.status);
    setAttempts(record.attempts);
  }, [record]);

  const resolved = status !== "open";
  const canReveal = !resolved && attempts >= 2;

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (resolved) return;
    const typed = value.trim();
    if (!typed) return;

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (checkAnswer(typed, accepts)) {
      setStatus("correct");
      setLastWrong(false);
      onResolve({ status: "correct", attempts: nextAttempts });
    } else {
      setLastWrong(true);
    }
  };

  const reveal = () => {
    setStatus("revealed");
    setLastWrong(false);
    onResolve({ status: "revealed", attempts });
  };

  return (
    <div
      className={`rounded-xl border border-black p-3.5 ${
        status === "revealed" ? "bg-[#fdf6e3]" : "bg-[#f2fce2]"
      }`}
    >
      <h3 className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#4d7c0f] mb-1.5">
        <Lightbulb className="w-3.5 h-3.5" />
        Checkpoint
        {status === "correct" && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#ccff00] border border-black px-2 py-0.5 text-[9px] text-black">
            <Check className="w-2.5 h-2.5" />
            CORRECT
          </span>
        )}
        {status === "revealed" && (
          <span className="inline-flex items-center gap-1 rounded-full bg-white border border-black px-2 py-0.5 text-[9px] text-zinc-700">
            <X className="w-2.5 h-2.5" />
            ANSWER SHOWN
          </span>
        )}
      </h3>

      <p className="text-xs font-semibold text-zinc-900 leading-relaxed">{question}</p>

      {resolved ? (
        <p className="mt-2 text-xs text-zinc-800 leading-relaxed border-t border-black/15 pt-2">
          {explanation}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-2 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                setLastWrong(false);
              }}
              placeholder={hint ?? "Short answer"}
              aria-label={`Answer for checkpoint: ${question}`}
              autoComplete="off"
              spellCheck={false}
              className={`min-w-0 flex-1 rounded-lg border bg-white px-2.5 py-1.5 text-xs font-mono text-black placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#ccff00] ${
                lastWrong ? "border-red-700" : "border-black"
              }`}
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold px-2.5 py-1.5 rounded-full border border-black bg-black text-[#ccff00] hover:bg-zinc-800 transition-colors"
            >
              <Check className="w-3 h-3" />
              Check
            </button>
            {canReveal && (
              <button
                type="button"
                onClick={reveal}
                className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold px-2.5 py-1.5 rounded-full border border-black bg-white hover:bg-zinc-100 transition-colors"
              >
                Show answer
              </button>
            )}
          </div>

          <p className="text-[10px] font-mono text-zinc-600">
            {lastWrong ? (
              <span className="inline-flex items-center gap-1 font-bold text-red-700">
                <X className="w-3 h-3" />
                Not quite — try again.
              </span>
            ) : attempts > 0 ? (
              `Attempts: ${attempts}`
            ) : (
              "Short answer — numbers accept a rounding tolerance."
            )}
          </p>
        </form>
      )}
    </div>
  );
}

export default function CurriculumModulePage() {
  const params = useParams<{ module: string }>();
  const slug = typeof params?.module === "string" ? params.module : "";

  const courseIndex = CURRICULUM.findIndex((m) => m.slug === slug);
  const course = courseIndex >= 0 ? CURRICULUM[courseIndex] : undefined;
  const nextModule = CURRICULUM[courseIndex + 1];

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [read, setRead] = useStoredState<ReadMap>(STORAGE_KEY, {});
  const [checks, setChecks] = useStoredState<CheckMap>(CHECK_STORAGE_KEY, {});

  if (!course) {
    return (
      <div className="min-h-screen bg-[#f8faf7] text-black flex flex-col font-sans">
        <Navbar onOpenSearch={() => setIsSearchOpen(true)} />
        <main className="flex-1 pt-24 pb-16 max-w-3xl mx-auto px-4 w-full">
          <h1 className="text-2xl font-black mb-2">Module not found</h1>
          <p className="text-sm text-zinc-600 mb-4">
            There is no curriculum module at <code className="font-mono">/learning/{slug}</code>.
          </p>
          <Link
            href="/learning"
            className="inline-flex items-center gap-1.5 text-xs font-mono font-bold px-3 py-1.5 rounded-full border border-black bg-white hover:bg-zinc-100"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Learning Hub
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const totalLessons = course.lessons.length;
  const readCount = course.lessons.filter((_, i) => read[`${slug}:${i}`]).length;
  const percent = Math.round((readCount / totalLessons) * 100);
  const totalMinutes = lessonMinutes(course);
  const checkRecords = course.lessons.map((_, i) => checks[`${slug}:${i}`]);
  const correctCount = checkRecords.filter((r) => r?.status === "correct").length;
  const revealedCount = checkRecords.filter((r) => r?.status === "revealed").length;
  const totalAttempts = checkRecords.reduce((n, r) => n + (r?.attempts ?? 0), 0);
  const moduleComplete = readCount === totalLessons;
  const outstanding = totalLessons - correctCount;

  const toggleRead = (index: number) => {
    const key = `${slug}:${index}`;
    setRead((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="min-h-screen bg-[#f8faf7] text-black flex flex-col font-sans">
      <Navbar onOpenSearch={() => setIsSearchOpen(true)} />

      <main className="flex-1 pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <Link
          href="/learning"
          className="inline-flex items-center space-x-1.5 text-xs font-mono text-zinc-600 hover:text-black mb-3 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Learning Hub</span>
        </Link>

        {/* Header */}
        <div className="pb-5 border-b border-black/15 mb-6">
          <div className="flex items-center space-x-1.5 mb-1">
            <span className="text-[#84cc16] font-black text-lg tracking-tighter">||</span>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-black">
              {course.category}
            </span>
            <span className="text-[#a3e635] font-black text-xs">{"///////"}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{course.title}</h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-600 max-w-2xl">{course.description}</p>

          <div className="flex flex-wrap items-center gap-2 mt-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-white border border-black shadow-brutal-sm">
              <BookOpen className="w-3 h-3" />
              {totalLessons} LESSONS
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-white border border-black shadow-brutal-sm">
              <Clock className="w-3 h-3" />
              {formatMinutes(totalMinutes)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-[#ccff00] border border-black shadow-brutal-sm">
              {course.level.toUpperCase()}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-start">
          {/* Lesson rail */}
          <aside className="lg:sticky lg:top-24 space-y-4">
            <div className="bg-white border-2 border-black rounded-2xl p-4 shadow-brutal">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-500">
                  Progress
                </span>
                <span className="text-sm font-black tabular-nums">{percent}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-zinc-100 border border-black overflow-hidden">
                <div
                  className="h-full bg-[#ccff00] border-r border-black transition-[width] duration-300"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <p className="mt-2 text-[10px] font-mono text-zinc-500">
                {readCount}/{totalLessons} lessons read · {correctCount}/{totalLessons}{" "}
                checkpoints correct
              </p>

              <ol className="mt-3 space-y-1">
                {course.lessons.map((lesson, i) => {
                  const isRead = Boolean(read[`${slug}:${i}`]);
                  return (
                    <li key={lesson.title}>
                      <a
                        href={`#lesson-${i + 1}`}
                        className="flex items-start gap-2 rounded-lg px-2 py-1.5 hover:bg-[#f4f6f0] transition-colors"
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 flex-shrink-0 flex items-center justify-center rounded border text-[9px] font-black ${
                            isRead
                              ? "bg-[#ccff00] border-black text-black"
                              : "bg-white border-zinc-300 text-zinc-600"
                          }`}
                        >
                          {isRead ? <Check className="w-3 h-3" /> : i + 1}
                        </span>
                        <span className="text-[11px] font-semibold text-zinc-800 leading-snug">
                          {lesson.title}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="bg-white border-2 border-black rounded-2xl p-4 shadow-brutal">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-500">
                You will learn
              </span>
              <ul className="mt-2 space-y-1.5">
                {course.outcomes.map((o) => (
                  <li key={o} className="flex items-center gap-1.5 text-[11px] text-zinc-800">
                    <CheckCircle className="w-3.5 h-3.5 text-[#84cc16] flex-shrink-0" />
                    <span>{o}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Lessons */}
          <article className="space-y-6">
            {moduleComplete && (
              <section
                aria-labelledby="module-summary-heading"
                className="bg-black text-white border-2 border-black rounded-2xl p-5 shadow-brutal"
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[#ccff00] font-black tracking-tighter">||</span>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ccff00]">
                    Module complete
                  </span>
                </div>
                <h2
                  id="module-summary-heading"
                  className="text-xl font-black tracking-tight"
                >
                  {course.title}
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  All {totalLessons} lessons read. Here is how the module went.
                </p>

                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                  {[
                    { label: "Lessons", value: `${readCount}/${totalLessons}` },
                    { label: "Checkpoints", value: `${correctCount}/${totalLessons}` },
                    { label: "Attempts", value: String(totalAttempts) },
                    { label: "Reading", value: `${totalMinutes} min` },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-lg border border-white/20 px-3 py-2"
                    >
                      <dt className="text-[9px] font-mono uppercase tracking-wider text-zinc-400">
                        {stat.label}
                      </dt>
                      <dd className="text-lg font-black tabular-nums">{stat.value}</dd>
                    </div>
                  ))}
                </dl>

                <p className="mt-3 text-[11px] leading-relaxed text-zinc-300">
                  {outstanding === 0
                    ? `Every checkpoint correct, in ${totalAttempts} attempt${totalAttempts === 1 ? "" : "s"} across the module.`
                    : `${outstanding} checkpoint${outstanding === 1 ? "" : "s"} still not correct${revealedCount > 0 ? ` (${revealedCount} with the answer shown)` : ""}. Re-read the section above each one — a shown answer is not the same as knowing it.`}
                </p>
              </section>
            )}

            {course.lessons.map((lesson, i) => {
              const isRead = Boolean(read[`${slug}:${i}`]);
              return (
                <section
                  key={lesson.title}
                  id={`lesson-${i + 1}`}
                  className="scroll-mt-24 bg-white border-2 border-black rounded-2xl shadow-brutal overflow-hidden"
                >
                  <header className="p-5 border-b-2 border-black bg-[#f4f6f0] flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-600">
                        Lesson {String(i + 1).padStart(2, "0")} · {lesson.minutes} min
                      </span>
                      <h2 className="text-lg font-black tracking-tight mt-0.5">{lesson.title}</h2>
                      <p className="text-xs text-zinc-600 mt-1">{lesson.summary}</p>
                    </div>
                    <div className="flex-shrink-0 flex flex-col items-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleRead(i)}
                        aria-pressed={isRead}
                        className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-bold px-2.5 py-1.5 rounded-full border border-black transition-colors ${
                          isRead ? "bg-[#ccff00] text-black" : "bg-white hover:bg-zinc-100"
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        {isRead ? "Read" : "Mark read"}
                      </button>
                      {lesson.bench && (
                        <Link
                          href={benchPresetHref(lesson.bench)}
                          className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2.5 py-1.5 rounded-full border border-black bg-white hover:bg-[#f2fce2] transition-colors"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Open on the bench
                        </Link>
                      )}
                    </div>
                  </header>

                  <div className="p-5 space-y-5">
                    {lesson.sections.map((section) => (
                      <div key={section.heading}>
                        <h3 className="text-sm font-black mb-1.5">{section.heading}</h3>
                        {section.body.map((para) => (
                          <p
                            key={para.slice(0, 40)}
                            className="text-xs text-zinc-700 leading-relaxed mb-2"
                          >
                            {para}
                          </p>
                        ))}

                        {section.formula && (
                          <div className="my-3 rounded-lg border border-black bg-black text-[#ccff00] px-3 py-2.5">
                            <code className="block text-[11px] font-mono leading-relaxed">
                              {section.formula.expression}
                            </code>
                            <p className="mt-1.5 text-[10px] font-mono text-zinc-400 leading-relaxed">
                              {section.formula.note}
                            </p>
                          </div>
                        )}

                        {section.bullets && (
                          <ul className="mt-2 space-y-1.5">
                            {section.bullets.map((b) => (
                              <li
                                key={b.slice(0, 40)}
                                className="flex items-start gap-2 text-[11px] text-zinc-700 leading-relaxed"
                              >
                                <span className="mt-1.5 w-1 h-1 rounded-full bg-black flex-shrink-0" />
                                <span>{b}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}

                    {/* Checkpoint */}
                    <CheckpointBlock
                      question={lesson.checkpoint.question}
                      accepts={lesson.checkpoint.accepts}
                      hint={lesson.checkpoint.hint}
                      explanation={lesson.checkpoint.answer}
                      record={checks[`${slug}:${i}`]}
                      onResolve={(record) =>
                        setChecks((prev) => ({ ...prev, [`${slug}:${i}`]: record }))
                      }
                    />
                  </div>
                </section>
              );
            })}

            {/* Module footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border-2 border-black rounded-2xl p-4 shadow-brutal">
              <p className="text-xs font-mono text-zinc-600">
                <span className="font-bold text-black">
                  {readCount}/{totalLessons}
                </span>{" "}
                lessons read ·{" "}
                <span className="font-bold text-black">
                  {correctCount}/{totalLessons}
                </span>{" "}
                checkpoints correct
              </p>

              <div className="flex items-center gap-2">
                <Link
                  href="/learning"
                  className="inline-flex items-center gap-1.5 text-xs font-mono font-bold px-3 py-1.5 rounded-full border border-black bg-white hover:bg-zinc-100 transition-colors"
                >
                  All modules
                </Link>
                {nextModule && (
                  <Link
                    href={`/learning/${nextModule.slug}`}
                    className="inline-flex items-center gap-1.5 min-w-0 text-xs font-mono font-bold px-3 py-1.5 rounded-full border border-black bg-black text-[#ccff00] hover:bg-zinc-800 transition-colors"
                  >
                    <span className="truncate">Next: {nextModule.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 flex-shrink-0" />
                  </Link>
                )}
              </div>
            </div>
          </article>
        </div>
      </main>

      <Footer />

      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectProject={() => {}}
      />
    </div>
  );
}
