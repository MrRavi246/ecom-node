import type { ReactNode } from "react";

export function JsonLd({ value }: { value: unknown }): ReactNode {
  const json = JSON.stringify(value).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}

