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

export default function Home() {
  const [form, setForm] = useState({
    fullName: "",
    education: "",
    interests: "",
    goal: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <main className="mx-auto max-w-3xl space-y-8 p-6 py-12">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">{APP_NAME}</h1>
        <p className="text-muted-foreground">
          Tell us about yourself. We will map your skills and suggest career paths.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Discover</CardTitle>
          <CardDescription>Step 1 of your career plan</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <Input placeholder="Your name" value={form.fullName} onChange={set("fullName")} required />
            <Input
              placeholder="Education (e.g. Class 12 MPC, B.Tech CSE year 1)"
              value={form.education}
              onChange={set("education")}
              required
            />
            <Input
              placeholder="Interests, separated by commas (e.g. AI, design, music)"
              value={form.interests}
              onChange={set("interests")}
              required
            />
            <Input
              placeholder="Goal role (optional)"
              value={form.goal}
              onChange={set("goal")}
            />
            <Button type="submit" disabled={loading}>
              {loading ? "Analysing..." : "Discover my paths"}
            </Button>
            {error && <p className="text-sm text-red-500">{error}</p>}
          </form>
        </CardContent>
      </Card>

      {result && (
        <section className="space-y-6">
          <p>{result.summary}</p>

          <div className="space-y-2">
            <h2 className="text-xl font-semibold">Your skills</h2>
            <div className="flex flex-wrap gap-2">
              {result.skills.map((s) => (
                <Badge key={s.name} variant="secondary">
                  {s.name} · {s.level}/5
                </Badge>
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
        </section>
      )}
    </main>
  );
}