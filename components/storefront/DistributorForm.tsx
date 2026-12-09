"use client";

import { useState, type FormEvent } from "react";

export function DistributorForm() {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());

    try {
      const response = await fetch("/api/distributors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = (await response.json()) as {
        message?: string;
        error?: string;
      };
      if (!response.ok) {
        setMessage(result.error ?? "Application could not be submitted.");
        return;
      }
      form.reset();
      setMessage(result.message ?? "Your application has been submitted.");
    } catch {
      setMessage("Could not submit the application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="distributor-form" onSubmit={submit}>
      <div className="distributor-form-grid">
        <label>
          Full Name <span className="req">*</span>
          <input name="full_name" maxLength={150} required />
        </label>
        <label>
          Company / Firm Name
          <input name="company_name" maxLength={200} />
        </label>
        <label>
          Email Address <span className="req">*</span>
          <input type="email" name="email" maxLength={150} required />
        </label>
        <label>
          Phone / WhatsApp No. <span className="req">*</span>
          <input type="tel" name="phone" maxLength={20} required />
        </label>
        <label>
          City <span className="req">*</span>
          <input name="city" maxLength={100} required />
        </label>
        <label>
          State <span className="req">*</span>
          <input name="state" maxLength={100} required />
        </label>
        <label>
          Business Type
          <select name="business_type" defaultValue="Distributor">
            <option>Distributor</option>
            <option>Super Stockist</option>
            <option>Wholesaler</option>
            <option>Retailer</option>
            <option>E-commerce Reseller</option>
            <option>Other</option>
          </select>
        </label>
        <label>
          FMCG Experience
          <select name="experience_years" defaultValue="New to FMCG">
            <option>New to FMCG</option>
            <option>1 - 3 Years</option>
            <option>3 - 5 Years</option>
            <option>5+ Years</option>
          </select>
        </label>
      </div>
      <label>
        Additional Details / Retail Network Reach
        <textarea name="message" rows={4} maxLength={4000} />
      </label>
      <button className="btn-distributor-submit" type="submit" disabled={submitting}>
        {submitting ? "Submitting..." : "Submit Application"}
      </button>
      {message && (
        <p className="storefront-form-message" role="status">
          {message}
        </p>
      )}
    </form>
  );
}

