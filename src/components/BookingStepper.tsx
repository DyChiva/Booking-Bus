"use client";

export type BookingStep = "search" | "seats" | "details" | "confirmed";

const STEPS: BookingStep[] = ["search", "seats", "details", "confirmed"];

export default function BookingStepper({ step }: { step: BookingStep }) {
  const currentIdx = STEPS.indexOf(step);
  return (
    <div className="mx-auto w-full max-w-3xl" data-step={step} data-idx={currentIdx} />
  );
}