import { SiteHeader } from "@/components/site-header";
import { About, Contact, Courses, ExpertiseSection, Hero, Projects, SiteFooter } from "@/components/sections";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <About />
        <ExpertiseSection />
        <Courses />
        <Projects />
        <Contact />
      </main>
      <SiteFooter />
    </>
  );
}
