"use client";

import BlurFade from "@/components/magicui/blur-fade";
import { ProjectCard } from "@/components/project-card";
import { PROJECT_SEGMENTS, SEGMENT_TABS, type Segment } from "@/data/project-index";
import { useMemo, useState } from "react";

export function ProjectsGrid({ projects }: { projects: readonly any[] }) {
  const [active, setActive] = useState<Segment>("All");
  const [q, setQ] = useState("");

  const searchable = useMemo(
    () =>
      projects.map((p) => ({
        ...p,
        haystack: `${p.title} ${p.description} ${(p.technologies || []).join(" ")}`.toLowerCase(),
      })),
    [projects],
  );

  const filtered = useMemo(() => {
    return searchable.filter((p) => {
      const tabOk = active === "All" || PROJECT_SEGMENTS[p.slug] === active;
      const qOk = q.trim().length === 0 || p.haystack.includes(q.trim().toLowerCase());
      return tabOk && qOk;
    });
  }, [searchable, active, q]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex flex-wrap gap-2">
          {SEGMENT_TABS.map((t) => (
            <button
              key={t}
              onClick={() => setActive(t)}
              className={`px-3 py-1 rounded border text-sm ${t === active ? "bg-foreground text-background" : ""}`}
            >
              {t}
            </button>
          ))}
        </div>
        <input
          placeholder="Search projects..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="w-full sm:w-auto sm:ml-auto px-3 py-1.5 text-sm rounded border bg-background"
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {filtered.map((p) => (
          <BlurFade key={p.slug}>
            <ProjectCard
              href={p.href}
              title={p.title}
              description={p.description}
              dates={p.dates}
              tags={p.technologies ?? []}
              image={p.image}
              video={p.video}
              links={(p.links ?? []).map((l: any) => ({
                type: l.type || l.label || "Link",
                href: l.url || l.href || "#",
                icon: l.icon ?? null,
              }))}
            />
          </BlurFade>
        ))}
      </div>
    </div>
  );
}
