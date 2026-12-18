import { ArrowDown, ArrowRight, Bot, CodeXml, ExternalLink, Mail, Smartphone, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { courses, expertise, profile, projects, type Expertise } from "@/data/profile";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyEmailButton } from "@/components/copy-email-button";

const expertiseIcons: Record<Expertise["id"], LucideIcon> = {
  vibe: Sparkles,
  agentic: Bot,
  python: CodeXml,
  swiftui: Smartphone,
};

const mailto = `mailto:${profile.email}?subject=${encodeURIComponent("[강의 문의] ")}`;

function SectionHeading({ eyebrow, title, desc }: { eyebrow: string; title: string; desc?: string }) {
  return (
    <div className="mb-10 max-w-2xl">
      <p className="text-sm font-semibold tracking-wide text-primary/70 uppercase">{eyebrow}</p>
      <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
      {desc && <p className="mt-3 text-muted-foreground">{desc}</p>}
    </div>
  );
}

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden border-b">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--color-muted),transparent_70%)]"
      />
      <div className="relative mx-auto flex max-w-5xl flex-col items-start px-4 py-24 sm:py-32">
        <p className="text-sm font-medium text-muted-foreground">안녕하세요, {profile.role}</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-6xl">{profile.name}입니다</h1>
        <p className="mt-5 max-w-2xl text-lg text-muted-foreground sm:text-xl">{profile.tagline}</p>
        <ul className="mt-6 flex flex-wrap gap-2" aria-label="전문 분야">
          {profile.keywords.map((k) => (
            <li key={k}>
              <Badge variant="secondary" className="h-7 px-3 text-sm">
                {k}
              </Badge>
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-wrap gap-3">
          <a href={mailto} className={buttonVariants({ size: "lg", className: "h-10 px-4" })}>
            <Mail />
            강의 문의하기
          </a>
          <a href="#expertise" className={buttonVariants({ variant: "outline", size: "lg", className: "h-10 px-4" })}>
            강의 분야 보기
            <ArrowDown />
          </a>
        </div>
      </div>
    </section>
  );
}

export function About() {
  return (
    <section id="about" className="mx-auto max-w-5xl scroll-mt-14 px-4 py-20">
      <SectionHeading eyebrow="About" title="소개" desc={profile.intro} />
      <div className="grid gap-10 md:grid-cols-2">
        <div className="space-y-4 leading-relaxed">
          {profile.about.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <ul className="space-y-4">
          {profile.philosophy.map((item) => (
            <li key={item.title} className="rounded-xl border p-4">
              <p className="font-semibold">{item.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function ExpertiseSection() {
  return (
    <section id="expertise" className="scroll-mt-14 border-y bg-muted/40">
      <div className="mx-auto max-w-5xl px-4 py-20">
        <SectionHeading eyebrow="Expertise" title="강의 분야" desc="네 가지 분야를 입문부터 실무까지 가르칩니다." />
        <div className="grid gap-4 sm:grid-cols-2">
          {expertise.map((e) => {
            const Icon = expertiseIcons[e.id];
            return (
              <Card key={e.id} className="gap-3">
                <CardHeader>
                  <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Icon className="size-5" />
                  </div>
                  <CardTitle className="text-lg">
                    {e.title}
                    {e.subtitle !== e.title && (
                      <span className="ml-2 text-sm font-normal text-muted-foreground">{e.subtitle}</span>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="leading-relaxed text-muted-foreground">{e.description}</p>
                  <div className="flex gap-1.5">
                    {e.levels.map((l) => (
                      <Badge key={l} variant="outline">
                        {l}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Courses() {
  return (
    <section id="courses" className="mx-auto max-w-5xl scroll-mt-14 px-4 py-20">
      <SectionHeading eyebrow="Courses" title="강의" desc="진행 중이거나 진행했던 강의입니다." />
      <ul className="divide-y rounded-xl border">
        {courses.map((c) => (
          <li key={c.title} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {c.tags.map((t) => (
                  <Badge key={t} variant="secondary">
                    {t}
                  </Badge>
                ))}
                <span className="text-xs text-muted-foreground">{c.format}</span>
              </div>
              <h3 className="font-semibold">{c.title}</h3>
              <p className="text-sm text-muted-foreground">{c.description}</p>
            </div>
            <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
              <span className="text-sm text-muted-foreground">대상: {c.audience}</span>
              {c.link && (
                <a href={c.link} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "link", size: "sm" })}>
                  자세히 보기
                  <ArrowRight />
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Projects() {
  return (
    <section id="projects" className="scroll-mt-14 border-y bg-muted/40">
      <div className="mx-auto max-w-5xl px-4 py-20">
        <SectionHeading eyebrow="Projects" title="프로젝트 · 데모" desc="강의에서 사용한 데모와 개인 프로젝트입니다." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <Card key={p.title}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2 text-base">
                  {p.title}
                  {p.link && (
                    <a href={p.link} target="_blank" rel="noreferrer" aria-label={`${p.title} 열기`}>
                      <ExternalLink className="size-4 text-muted-foreground hover:text-foreground" />
                    </a>
                  )}
                </CardTitle>
                <CardDescription className="leading-relaxed">{p.description}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto flex flex-wrap gap-1.5">
                {p.stack.map((s) => (
                  <Badge key={s} variant="outline">
                    {s}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Contact() {
  return (
    <section id="contact" className="mx-auto max-w-5xl scroll-mt-14 px-4 py-20">
      <div className="rounded-2xl border bg-card p-8 text-center sm:p-12">
        <p className="text-sm font-semibold tracking-wide text-primary/70 uppercase">Contact</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">강의 문의</h2>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">
          강의, 특강, 기업 교육 문의는 이메일로 보내 주세요.
        </p>
        <a href={`mailto:${profile.email}`} className="mt-6 inline-block text-lg font-semibold underline-offset-4 hover:underline">
          {profile.email}
        </a>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a href={mailto} className={buttonVariants({ size: "lg", className: "h-10 px-4" })}>
            <Mail />
            메일 보내기
          </a>
          <CopyEmailButton email={profile.email} />
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row">
        <p>© 2026 {profile.name}. All rights reserved.</p>
        <a href={`mailto:${profile.email}`} className="hover:text-foreground">
          {profile.email}
        </a>
      </div>
    </footer>
  );
}
