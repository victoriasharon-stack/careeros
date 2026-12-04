"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ReactFlow, Background, Controls, type Node, type Edge } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { SiteNav } from "@/components/site-nav";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Status = "todo" | "doing" | "done";
type RNode = {
  id: string;
  title: string;
  description: string;
  skill: string;
  position: number;
  status: Status;
  resources: { weeks?: number; ideas?: string[] } | null;
};

const COLORS: Record<Status, string> = {
  todo: "#e5e7eb",
  doing: "#fde68a",
  done: "#bbf7d0",
};

export default function RoadmapPage() {
  const [nodes, setNodes] = useState<RNode[]>([]);
  const [target, setTarget] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [needsDiscover, setNeedsDiscover] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    const res = await fetch("/api/roadmap");
    if (res.status === 401) {
      setNeedsDiscover(true);
      setLoading(false);
      return;
    }
    const data = await res.json();
    setNodes(data.nodes ?? []);
    setTarget(data.roadmap?.target_role ?? "");
    if (data.nodes?.length) setSelectedId((cur) => cur ?? data.nodes[0].id);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function generate() {
    setGenerating(true);
    setError("");
    setNeedsDiscover(false);
    const res = await fetch("/api/roadmap", { method: "POST" });
    if (res.status === 400 || res.status === 401) {
      setNeedsDiscover(true);
    } else if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Something went wrong");
    } else {
      setSelectedId(null);
      await load();
    }
    setGenerating(false);
  }

  async function setStatus(id: string, status: Status) {
    const prev = nodes;
    setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, status } : n)));
    const res = await fetch("/api/roadmap", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nodeId: id, status }),
    });
    if (!res.ok) setNodes(prev);
  }

  const rfNodes: Node[] = useMemo(
    () =>
      nodes.map((n, i) => ({
        id: n.id,
        position: { x: i % 2 === 0 ? 0 : 300, y: i * 120 },
        data: { label: `${i + 1}. ${n.title}` },
        style: {
          background: COLORS[n.status],
          border: n.id === selectedId ? "2px solid #111" : "1px solid #999",
          borderRadius: 8,
          padding: 8,
          width: 240,
          color: "#111",
          fontSize: 13,
        },
      })),
    [nodes, selectedId]
  );

  const rfEdges: Edge[] = useMemo(
    () =>
      nodes.slice(1).map((n, i) => ({
        id: `e${i}`,
        source: nodes[i].id,
        target: n.id,
      })),
    [nodes]
  );

  const selected = nodes.find((n) => n.id === selectedId) ?? null;
  const doneCount = nodes.filter((n) => n.status === "done").length;
  const pct = nodes.length ? Math.round((doneCount / nodes.length) * 100) : 0;

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-6" style={{ fontFamily: "sans-serif" }}>
      <SiteNav />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Your roadmap</h1>
          {target && <p className="text-sm text-muted-foreground">Target: {target}</p>}
        </div>
        <Button onClick={generate} disabled={generating}>
          {generating ? "Building..." : nodes.length ? "Regenerate roadmap" : "Generate my roadmap"}
        </Button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {needsDiscover && (
        <Card>
          <CardHeader>
            <CardTitle>Start with Discover</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>Tell us about yourself first so the roadmap fits you.</p>
            <Link href="/" className="underline">
              Go to Discover
            </Link>
          </CardContent>
        </Card>
      )}

      {loading && <p className="text-sm text-muted-foreground">Loading...</p>}

      {!loading && nodes.length > 0 && (
        <>
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <span>Progress</span>
              <span>
                {doneCount}/{nodes.length} done ({pct}%)
              </span>
            </div>
            <div className="h-2 w-full rounded bg-gray-200">
              <div className="h-2 rounded bg-green-500" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-[1fr_340px]">
            <div style={{ height: 620 }} className="rounded border">
              <ReactFlow
                nodes={rfNodes}
                edges={rfEdges}
                fitView
                nodesDraggable={false}
                onNodeClick={(_, node) => setSelectedId(node.id)}
              >
                <Background />
                <Controls showInteractive={false} />
              </ReactFlow>
            </div>

            {selected && (
              <Card>
                <CardHeader>
                  <CardTitle>{selected.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <p>{selected.description}</p>
                  <div className="flex flex-wrap gap-2">
                    <Badge>{selected.skill}</Badge>
                    {selected.resources?.weeks && (
                      <Badge variant="outline">~{selected.resources.weeks} weeks</Badge>
                    )}
                  </div>
                  {selected.resources?.ideas && selected.resources.ideas.length > 0 && (
                    <div className="space-y-1">
                      <p className="font-medium">Find resources</p>
                      <ul className="list-disc space-y-1 pl-5">
                        {selected.resources.ideas.map((idea) => (
                          <li key={idea}>
                            <a
                              className="underline"
                              href={`https://www.google.com/search?q=${encodeURIComponent(idea)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {idea}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="flex gap-2">
                    {(["todo", "doing", "done"] as Status[]).map((s) => (
                      <Button
                        key={s}
                        size="sm"
                        variant={selected.status === s ? "default" : "outline"}
                        onClick={() => setStatus(selected.id, s)}
                      >
                        {s === "todo" ? "To do" : s === "doing" ? "Doing" : "Done"}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </>
      )}
    </main>
  );
}