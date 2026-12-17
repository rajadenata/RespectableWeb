"use client";

import { useState } from "react";

export function ExpandableAbout({
  summaryHtml,
  descriptionHtml,
  historyHtml,
}: {
  summaryHtml: string;
  descriptionHtml: string;
  historyHtml: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasMore = Boolean(descriptionHtml || historyHtml);

  return (
    <div className="about-expandable">
      {summaryHtml ? (
        <div className="public-prose about-summary" dangerouslySetInnerHTML={{ __html: summaryHtml }} />
      ) : null}

      {expanded && hasMore ? (
        <div className="public-grid public-grid-2 about-full">
          <div className="public-prose" dangerouslySetInnerHTML={{ __html: descriptionHtml }} />
          <div className="public-prose" dangerouslySetInnerHTML={{ __html: historyHtml }} />
        </div>
      ) : null}

      {hasMore ? (
        <div className="about-toggle-wrap">
          <button
            type="button"
            className="about-toggle"
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? "Tutup" : "Baca selengkapnya"}
            <span aria-hidden="true">{expanded ? " ↑" : " →"}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
