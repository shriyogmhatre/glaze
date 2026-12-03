"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { useStore } from "@/components/store-provider";
import { ErrorMessage, errorText } from "@/components/ui";
import { indiaToday } from "@/lib/commerce";

const times = ["10:00 AM", "11:30 AM", "1:00 PM", "3:00 PM", "4:30 PM"];
const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const displayDate = (value: string) =>
  value
    ? new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Choose a date";
export default function BookingPage() {
  const { catalog, book, mode, ready } = useStore();
  const today = indiaToday();
  const [month, setMonth] = useState(
    () => new Date(`${today.slice(0, 7)}-01T12:00:00`),
  );
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [step, setStep] = useState(1);
  const [details, setDetails] = useState({
    name: "",
    email: "",
    phone: "",
    notes: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const calendarRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (step === 1)
      (
        calendarRef.current?.querySelector(
          "button[data-date]:not(:disabled)",
        ) as HTMLButtonElement | null
      )?.focus({ preventScroll: true });
    else if (step >= 3) headingRef.current?.focus({ preventScroll: true });
  }, [step]);
  const limit = new Date(`${today}T12:00:00`);
  limit.setDate(limit.getDate() + 90);
  const cells: (number | null)[] = [
    ...Array(month.getDay()).fill(null),
    ...Array.from(
      {
        length: new Date(
          month.getFullYear(),
          month.getMonth() + 1,
          0,
        ).getDate(),
      },
      (_, index) => index + 1,
    ),
  ];
  const isFirstMonth = dateKey(month).slice(0, 7) === today.slice(0, 7);
  const isLastMonth =
    month.getFullYear() === limit.getFullYear() &&
    month.getMonth() === limit.getMonth();
  async function confirm() {
    setBusy(true);
    setError("");
    try {
      const id = await book({ ...details, date, time });
      setReference(id.slice(-8).toUpperCase());
      setStep(4);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <SiteShell>
      <main id="main" className="wrap page-main booking-page max-w-6xl">
        <div className="mb-12 text-center">
          <p className="eyebrow mb-4 font-semibold tracking-[.28em]">
            A little ritual, made personal
          </p>
          <h1 className="page-title-enter text-5xl leading-[.95] sm:text-7xl">
            Book a Trial
          </h1>
          <p className="mt-6 text-xl leading-relaxed text-muted">
            Experience the Glazee difference — try before you buy.
          </p>
        </div>
        <ol
          aria-label="Booking progress"
          className="mx-auto mb-12 grid max-w-3xl grid-cols-4 gap-3 sm:gap-6"
        >
          {["Date & Time", "Your Details", "Payment", "Confirmation"].map(
            (label, index) => (
              <li
                key={label}
                aria-current={step === index + 1 ? "step" : undefined}
                className="min-w-0"
              >
                <div className="flex flex-col items-center gap-3 sm:flex-row">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm ${step >= index + 1 ? "bg-sage text-white" : "border border-line text-muted"}`}
                  >
                    {step > index + 1 ? <Check size={15} /> : index + 1}
                  </span>
                  <span
                    className={`text-center text-sm font-semibold ${step >= index + 1 ? "text-ink" : "text-muted"}`}
                  >
                    {label}
                  </span>
                </div>
                <div
                  className={`mt-3 h-px ${step >= index + 1 ? "bg-sage" : "bg-line"}`}
                />
              </li>
            ),
          )}
        </ol>
        {!catalog.settings.acceptingBookings ? (
          <div className="panel text-center">
            <h2 className="text-4xl">A little pause.</h2>
            <p className="my-6 text-muted">
              Our trial calendar is currently closed. Check back soon for your
              next lovely moment.
            </p>
            <Link href="/shop" className="btn">
              Explore the collection
            </Link>
          </div>
        ) : (
          <section
            key={step}
            className="step-stage rounded-[32px] bg-surface p-5 shadow-[0_18px_60px_-28px_rgba(61,65,57,.35)] sm:p-10 lg:p-14"
          >
            {step === 1 && (
              <>
                <div className="grid gap-12 lg:grid-cols-[1.15fr_.85fr]">
                  <div>
                    <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <p className="eyebrow mb-2">Step one</p>
                        <h2 className="text-3xl sm:text-4xl">
                          Find your moment
                        </h2>
                      </div>
                      <p className="text-sm text-muted">{displayDate(date)}</p>
                    </div>
                    <div
                      ref={calendarRef}
                      className="rounded-[24px] border border-line/65 bg-paper/50 p-4 sm:p-7"
                    >
                      <div className="mb-7 flex items-center justify-between">
                        <button
                          className="icon-btn text-sage"
                          aria-label="Previous month"
                          disabled={isFirstMonth}
                          onClick={() =>
                            setMonth(
                              new Date(
                                month.getFullYear(),
                                month.getMonth() - 1,
                                1,
                                12,
                              ),
                            )
                          }
                        >
                          <ChevronLeft size={20} />
                        </button>
                        <h3 aria-live="polite" className="text-2xl">
                          {month.toLocaleDateString("en-IN", {
                            month: "long",
                            year: "numeric",
                          })}
                        </h3>
                        <button
                          className="icon-btn text-sage"
                          aria-label="Next month"
                          disabled={isLastMonth}
                          onClick={() =>
                            setMonth(
                              new Date(
                                month.getFullYear(),
                                month.getMonth() + 1,
                                1,
                                12,
                              ),
                            )
                          }
                        >
                          <ChevronRight size={20} />
                        </button>
                      </div>
                      <div className="grid grid-cols-7 gap-y-2 text-center">
                        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                          (day) => (
                            <span
                              key={day}
                              className="pb-3 text-xs uppercase tracking-wider text-muted"
                            >
                              {day}
                            </span>
                          ),
                        )}
                        {cells.map((day, index) => {
                          const value = day
                            ? dateKey(
                                new Date(
                                  month.getFullYear(),
                                  month.getMonth(),
                                  day,
                                  12,
                                ),
                              )
                            : "";
                          const disabled =
                            value <= today || value > dateKey(limit);
                          return day ? (
                            <button
                              key={value}
                              data-date={value}
                              aria-label={displayDate(value)}
                              aria-pressed={date === value}
                              disabled={disabled}
                              onClick={() => {
                                setDate(value);
                                setError("");
                              }}
                              onKeyDown={(e) => {
                                const offset = (
                                  {
                                    ArrowLeft: -1,
                                    ArrowRight: 1,
                                    ArrowUp: -7,
                                    ArrowDown: 7,
                                  } as Record<string, number>
                                )[e.key];
                                if (offset !== undefined) {
                                  e.preventDefault();
                                  const target = new Date(`${value}T12:00:00`);
                                  target.setDate(target.getDate() + offset);
                                  (
                                    calendarRef.current?.querySelector(
                                      `button[data-date="${dateKey(target)}"]:not(:disabled)`,
                                    ) as HTMLButtonElement | null
                                  )?.focus();
                                }
                              }}
                              className={`mx-auto flex h-10 w-10 items-center justify-center rounded-full text-sm transition ${date === value ? "bg-sage font-semibold text-white shadow-lg" : "hover:bg-sage/10"}`}
                            >
                              {day}
                            </button>
                          ) : (
                            <span key={`empty-${index}`} className="h-10" />
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col justify-end">
                    <div className="mb-8 border-b border-line/65 pb-6">
                      <p className="eyebrow mb-2">Available times</p>
                      <h2 className="text-3xl">Pick a time</h2>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
                      {times.map((slot) => (
                        <button
                          key={slot}
                          aria-pressed={time === slot}
                          onClick={() => setTime(slot)}
                          className={`flex items-center justify-center gap-2 rounded-full border px-3 py-3 text-sm transition ${time === slot ? "border-sage bg-sage text-white" : "border-line hover:border-sage hover:text-sage"}`}
                        >
                          <Clock size={15} />
                          {slot}
                        </button>
                      ))}
                    </div>
                    <p className="mt-8 text-sm leading-relaxed text-muted">
                      Trials are complimentary and take approximately 30
                      minutes. We’ll help you find your perfect fit.
                    </p>
                  </div>
                </div>
                <div className="mt-10 flex justify-end border-t border-line/60 pt-7">
                  <button
                    className="btn min-w-28"
                    disabled={!date || !time || !ready}
                    onClick={() => setStep(2)}
                  >
                    Next
                  </button>
                </div>
              </>
            )}
            {step === 2 && (
              <form
                className="mx-auto max-w-2xl"
                onSubmit={(e) => {
                  e.preventDefault();
                  setStep(3);
                }}
              >
                <p className="eyebrow mb-2">Step two</p>
                <h2 className="mb-3 text-4xl">Tell us a little about you</h2>
                <p className="mb-10 text-lg text-muted">
                  We’ll use these details to make your visit feel effortless.
                </p>
                <div className="grid gap-7 sm:grid-cols-2">
                  <label className="form-label">
                    Full Name
                    <input
                      autoFocus
                      className="field rounded-full"
                      autoComplete="name"
                      required
                      maxLength={100}
                      value={details.name}
                      onChange={(e) =>
                        setDetails({ ...details, name: e.target.value })
                      }
                      placeholder="Your name"
                    />
                  </label>
                  <label className="form-label">
                    Email Address
                    <input
                      className="field rounded-full"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={254}
                      value={details.email}
                      onChange={(e) =>
                        setDetails({ ...details, email: e.target.value })
                      }
                      placeholder="you@example.com"
                    />
                  </label>
                  <label className="form-label sm:col-span-2">
                    Phone Number
                    <input
                      className="field rounded-full"
                      type="tel"
                      autoComplete="tel"
                      required
                      pattern="[+0-9 -]{10,16}"
                      maxLength={16}
                      value={details.phone}
                      onChange={(e) =>
                        setDetails({ ...details, phone: e.target.value })
                      }
                      placeholder="+91 98765 43210"
                    />
                  </label>
                  <label className="form-label sm:col-span-2">
                    Anything you’d like us to know? (optional)
                    <textarea
                      className="field min-h-28"
                      maxLength={1000}
                      value={details.notes}
                      onChange={(e) =>
                        setDetails({ ...details, notes: e.target.value })
                      }
                      placeholder="A style you love, a special occasion, or a question…"
                    />
                  </label>
                </div>
                <div className="mt-10 flex justify-between border-t border-line/60 pt-7">
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setStep(1)}
                  >
                    Back
                  </button>
                  <button className="btn">Next</button>
                </div>
              </form>
            )}
            {step === 3 && (
              <div className="mx-auto max-w-2xl">
                <p className="eyebrow mb-3">Step three</p>
                <h2 ref={headingRef} tabIndex={-1} className="text-4xl">
                  A moment, on us.
                </h2>
                <p className="mt-5 text-lg text-muted">
                  Your 30-minute trial is complimentary. No payment details are
                  needed.
                </p>
                <div className="my-8 rounded-3xl border border-line bg-paper/60 p-6">
                  <div className="mb-4 flex items-center gap-3 text-sage">
                    <CalendarDays size={21} />
                    <span>
                      {displayDate(date)} · {time} IST
                    </span>
                  </div>
                  <p className="text-xl">{details.name}</p>
                  <p className="mt-2 text-muted">
                    {details.email} · {details.phone}
                  </p>
                  <div className="mt-6 flex justify-between border-t border-line pt-5">
                    <span>Trial total</span>
                    <strong>Complimentary</strong>
                  </div>
                </div>
                {mode === "demo" && (
                  <p className="mb-6 text-sm text-muted">
                    Local demo: your request will appear in this browser’s admin
                    console. The studio will not be notified.
                  </p>
                )}
                {error && <ErrorMessage>{error}</ErrorMessage>}
                <div className="mt-8 flex flex-wrap justify-between gap-3">
                  <button
                    className="btn btn-outline"
                    disabled={busy}
                    onClick={() => setStep(2)}
                  >
                    Back
                  </button>
                  <button
                    className="btn"
                    disabled={busy || !ready}
                    onClick={() => void confirm()}
                  >
                    {busy ? "Reserving…" : "Confirm booking"}
                  </button>
                </div>
              </div>
            )}
            {step === 4 && (
              <div className="mx-auto max-w-2xl py-5 text-center">
                <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-full bg-sage/15 text-sage">
                  <Check size={34} />
                </div>
                <p className="eyebrow mb-4">Your lovely moment awaits</p>
                <h2 ref={headingRef} tabIndex={-1} className="text-5xl">
                  You’re on the calendar.
                </h2>
                <p className="mt-6 text-xl">
                  {displayDate(date)} at {time} IST
                </p>
                <p className="mt-4 leading-relaxed text-muted">
                  {mode === "demo"
                    ? "Your demo booking is saved in the local studio console."
                    : "Your trial request has been saved. The studio will review your booking and contact you using the details provided."}
                </p>
                <p className="mt-5 text-sm uppercase tracking-widest text-sage">
                  Reference {reference}
                </p>
                <Link className="btn mt-9" href="/shop">
                  Explore your next set
                </Link>
              </div>
            )}
          </section>
        )}
        <p className="mt-8 flex items-center justify-center gap-2 text-sm text-muted">
          <ShieldCheck size={16} />A personal experience, considered carefully.
        </p>
      </main>
    </SiteShell>
  );
}
