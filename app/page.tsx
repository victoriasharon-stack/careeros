"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { APP_NAME } from "@/lib/config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Result = {
  summary: string;
  skills: { name: string; level: number }[];
  careerPaths: {
    role: string;
    why: string;
    matchedSkills: string[];
    missingSkills: string[];
  }[];
};

type Opportunity = {
  title: string;
  org: string;
  kind: string;
  url: string;
  deadline: string;
  reason: string;
};

export default function Home() {
  const [form, setForm] = useState({
    fullName: "",
    education: "",
    interests: "",
    goal: "",
    location: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [opps, setOpps] = useState<Opportunity[] | null>(null);
  const [oppsLoading, setOppsLoading] = useState(false);
  const [oppsError, setOppsError] = useState<string | null>(null);
  const [oppsNote, setOppsNote] = useState("");

  async function loadOpportunities(location: string) {
    setOppsLoading(true);
    setOppsError(null);
    try {
      const res = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ location }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not load opportunities");
      setOpps(json.opportunities);
      setOppsNote(json.note ?? "");
    } catch (err) {
      setOppsError(err instanceof Error ? err.message : "Could not load opportunities");
    } finally {
      setOppsLoading(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setOpps(null);
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        const { error: authError } = await supabase.auth.signInAnonymously();
        if (authError) throw new Error(authError.message);
      }
      const res = await fetch("/api/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong");
      setResult(json);
      loadOpportunities(form.location);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <main
      className="mx-auto max-w-3xl space-y-10 p-6 py-12"
      style={{
        fontFamily:
          "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{APP_NAME}</h1>
        <p className="text-muted-foreground">
          Your AI career operating system. Any field, any goal: get a skill map, career paths
          and real opportunities.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>1. Discover</CardTitle>
          <CardDescription>Tell us where you are today</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-3">
            <Input placeholder="Your name" value={form.fullName} onChange={set("fullName")} required />
            <Input
              placeholder="Education (e.g. Class 12 MPC, BBA year 2, B.A. Political Science)"
              value={form.education}
              onChange={set("education")}
              required
            />
            <Input
              placeholder="Interests, separated by commas (e.g. diplomacy, economics, music)"
              value={form.interests}
              onChange={set("interests")}
              required
            />
            <Input placeholder="Goal role (optional)" value={form.goal} onChange={set("goal")} />
            <Input
              placeholder="Country or city (optional)"
              value={form.location}
              onChange={set("location")}
            />
            <Button type="submit" disabled={loading}>
              {loading ? "Analysing..." : "Discover my paths"}
            </Button>
            {error && <p className="text-sm text-red-500">{error}</p>}
          </form>
        </CardContent>
      </Card>

      {result && (
        <section className="space-y-10">
          <p className="text-lg">{result.summary}</p>

          <div className="space-y-3">
            <h2 className="text-xl font-semibold">Your skills</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {result.skills.map((s) => (
                <div key={s.name} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>{s.name}</span>
                    <span className="text-muted-foreground">{s.level}/5</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-foreground"
                      style={{ width: `${s.level * 20}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Suggested career paths</h2>
            {result.careerPaths.map((p) => (
              <Card key={p.role}>
                <CardHeader>
                  <CardTitle>{p.role}</CardTitle>
                  <CardDescription>{p.why}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-muted-foreground">You have:</span>
                    {p.matchedSkills.map((s) => (
                      <Badge key={s}>{s}</Badge>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-muted-foreground">To learn:</span>
                    {p.missingSkills.map((s) => (
                      <Badge key={s} variant="outline">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold">Opportunities for you</h2>
              <p className="text-sm text-muted-foreground">
                {oppsNote || "Always confirm details on the official page."}
              </p>
            </div>
            {oppsLoading && (
              <p className="text-sm text-muted-foreground">
                Finding opportunities for you. This can take up to 30 seconds...
              </p>
            )}
            {oppsError && (
              <div className="space-y-2">
                <p className="text-sm text-red-500">{oppsError}</p>
                <Button variant="outline" onClick={() => loadOpportunities(form.location)}>
                  Try again
                </Button>
              </div>
            )}
            {opps?.map((o) => (
              <Card key={o.url}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle>{o.title}</CardTitle>
                    <Badge variant="secondary" className="capitalize">
                      {o.kind}
                    </Badge>
                  </div>
                  <CardDescription>
                    {o.org}
                    {o.deadline ? ` · Deadline: ${o.deadline}` : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <p>{o.reason}</p>
                  <a
                    href={o.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block underline underline-offset-4"
                  >
                    Open official page
                  </a>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}