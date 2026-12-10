"use client";

import { useState, type FormEvent } from "react";
import { trackLead } from "@/lib/analytics";
import { VIEWING } from "../content";
import { Button } from "./ui";
import s from "./ViewingForm.module.css";

export type ViewingRequest = {
  fullName: string;
  email: string;
  phone: string;
  buyerLocation: string;
  preferredTime: string;
  purchaseTimeline: string;
  question: string;
};

async function submitViewingRequest(data: ViewingRequest) {
  const response = await fetch("/api/private-viewing", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: data.fullName,
      email: data.email,
      phone: data.phone,
      buyerLocation: data.buyerLocation,
      preferredTime: data.preferredTime,
      purchaseTimeline: data.purchaseTimeline,
      question: data.question,
    }),
  });

  if (!response.ok) throw new Error("Private viewing request failed");
}

export default function ViewingForm({
  onSubmit = submitViewingRequest,
}: {
  onSubmit?: (data: ViewingRequest) => void | Promise<void>;
}) {
  const [timeline, setTimeline] = useState<string>("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");

  async function handle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setStatus("submitting");

    try {
      await onSubmit({
        fullName: String(f.get("fullName") ?? ""),
        email: String(f.get("email") ?? ""),
        phone: String(f.get("phone") ?? ""),
        buyerLocation: String(f.get("buyerLocation") ?? ""),
        preferredTime: String(f.get("preferredTime") ?? ""),
        purchaseTimeline: timeline,
        question: String(f.get("question") ?? ""),
      });
      trackLead("private-viewing");
      form.reset();
      setTimeline("");
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  return (
    <form className={s.form} onSubmit={handle} aria-busy={status === "submitting"}>
      <p className={s.formTitle}>{VIEWING.formTitle}</p>
      <div className={s.grid}>
        <label className={`${s.field} ${s.aName}`}>
          <span className={s.label}>Full name</span>
          <input className={s.input} name="fullName" autoComplete="name" placeholder="Your full name" required />
        </label>
        <label className={`${s.field} ${s.aEmail}`}>
          <span className={s.label}>Email</span>
          <input className={s.input} type="email" name="email" autoComplete="email" placeholder="Your email address" required />
        </label>
        <label className={`${s.field} ${s.aPhone}`}>
          <span className={s.label}>Phone number</span>
          <input className={s.input} type="tel" name="phone" autoComplete="tel" placeholder="Include your country code" required />
        </label>
        <label className={`${s.field} ${s.aQuestion}`}>
          <span className={s.label}>Question (optional)</span>
          <textarea className={`${s.input} ${s.textarea}`} name="question" rows={1} placeholder="What would you like to know?" />
        </label>
        <label className={`${s.field} ${s.aLocation}`}>
          <span className={s.label}>Buyer location</span>
          <input className={s.input} name="buyerLocation" autoComplete="address-level2" placeholder="City and country" />
        </label>
        <label className={`${s.field} ${s.aTime}`}>
          <span className={s.label}>Preferred day and time</span>
          <input className={s.input} name="preferredTime" placeholder="Include your time zone" />
          <span className={s.note}>{VIEWING.timingNote}</span>
        </label>
        <fieldset className={`${s.field} ${s.fieldset} ${s.aTimeline}`}>
          <legend className={s.label}>Purchase timeline</legend>
          <div className={s.options} role="radiogroup">
            {VIEWING.timelineOptions.map((o) => (
              <label key={o} className={`${s.option} ${timeline === o ? s.selected : ""}`}>
                <input
                  type="radio"
                  name="purchaseTimeline"
                  value={o}
                  checked={timeline === o}
                  onChange={() => setTimeline(o)}
                  className={s.srOnly}
                />
                {o}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className={s.actions}>
        <Button type="submit" className={s.submit} disabled={status === "submitting"}>
          {status === "submitting" ? "Sending request" : VIEWING.submit}
        </Button>
        <Button
          href={VIEWING.productPaperHref}
          download
          variant="outlineLight"
          className={s.download}
        >
          {VIEWING.productPaperButton}
        </Button>
      </div>
      <p className={s.status} aria-live="polite" data-error={status === "error" || undefined}>
        {status === "success" && "Your request has been received."}
        {status === "error" && "We could not receive your request just now. Please try again."}
      </p>
    </form>
  );
}
