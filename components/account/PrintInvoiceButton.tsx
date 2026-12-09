"use client";

export function PrintInvoiceButton() {
  return (
    <button type="button" className="btn-oh-action btn-oh-primary" onClick={() => window.print()}>
      Print / Save as PDF
    </button>
  );
}
