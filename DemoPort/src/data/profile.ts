// 사이트에 표시되는 모든 내용은 이 파일에서 수정합니다.
// "예시"라고 적힌 항목은 실제 내용으로 바꿔 주세요.

export type Level = "입문" | "중급" | "실무";

export type Expertise = {
  id: "vibe" | "agentic" | "python" | "swiftui";
  title: string;
  subtitle: string;
  description: string;
  levels: Level[];
};

export type Course = {
  title: string;
  tags: string[];
  audience: string;
  format: string;
  description: string;
  link?: string;
};

export type Project = {
  title: string;
  description: string;
  stack: string[];
  link?: string;
};

export const profile = {
  name: "박정현",
  role: "개발 강사",
  tagline: "AI와 함께 코딩하는 법을 가르치는 개발 강사",
  intro:
    "바이브코딩과 에이전틱코딩으로 아이디어를 빠르게 제품으로 만드는 방법, 그리고 그 바탕이 되는 Python과 SwiftUI를 가르칩니다.",
  email: "jeonghyunlucky7@gmail.com",
  keywords: ["바이브코딩", "에이전틱코딩", "Python", "SwiftUI"],
  about: [
    // 예시 소개글
    "코드를 한 줄씩 외우는 것보다, 만들고 싶은 것을 분명히 말하고 AI와 함께 완성해 가는 힘이 더 중요해졌다고 믿습니다.",
    "입문자는 첫 결과물을 빠르게 손에 쥐고, 현업 개발자는 AI 에이전트와 협업하는 새로운 작업 방식을 익히도록 돕습니다.",
  ],
  philosophy: [
    { title: "만들면서 배운다", text: "모든 강의는 직접 동작하는 결과물로 끝납니다." },
    { title: "AI는 동료다", text: "AI에게 맡기고, 검토하고, 함께 고치는 법을 익힙니다." },
    { title: "기초는 단단하게", text: "도구가 바뀌어도 남는 Python·SwiftUI 기본기를 다집니다." },
  ],
};

export const expertise: Expertise[] = [
  {
    id: "vibe",
    title: "바이브코딩",
    subtitle: "Vibe Coding",
    description:
      "AI에게 자연어로 의도를 전달하며 빠르게 프로토타입을 만드는 방법을 배웁니다. 코딩 경험이 적어도 첫 서비스를 완성할 수 있습니다.",
    levels: ["입문", "중급"],
  },
  {
    id: "agentic",
    title: "에이전틱코딩",
    subtitle: "Agentic Coding",
    description:
      "Claude Code 같은 AI 에이전트에게 작업을 맡기고, 계획·검토·수정하며 협업하는 실무 개발 방식을 익힙니다.",
    levels: ["중급", "실무"],
  },
  {
    id: "python",
    title: "Python",
    subtitle: "Python",
    description:
      "기초 문법부터 업무 자동화, 데이터 처리, AI API 활용까지 바로 쓸 수 있는 Python을 다룹니다.",
    levels: ["입문", "중급", "실무"],
  },
  {
    id: "swiftui",
    title: "SwiftUI",
    subtitle: "SwiftUI",
    description:
      "iOS/macOS 앱 화면을 선언형으로 만드는 방법부터 앱 출시 과정까지 따라가며 나만의 앱을 완성합니다.",
    levels: ["입문", "중급"],
  },
];

// 예시 강의 목록
export const courses: Course[] = [
  {
    title: "바이브코딩으로 하루 만에 웹서비스 만들기",
    tags: ["바이브코딩"],
    audience: "비전공자 · 입문자",
    format: "오프라인 · 1일 특강",
    description: "AI와 대화하며 기획부터 배포까지 나만의 웹서비스를 완성합니다.",
  },
  {
    title: "Claude Code로 배우는 에이전틱코딩 실무",
    tags: ["에이전틱코딩"],
    audience: "현업 개발자",
    format: "온라인 · 4주",
    description: "AI 에이전트에게 작업을 맡기고 검토하는 팀 단위 개발 흐름을 실습합니다.",
  },
  {
    title: "업무 자동화를 위한 Python",
    tags: ["Python"],
    audience: "직장인 · 입문자",
    format: "온라인 · 6주",
    description: "엑셀, 파일, 웹 데이터를 다루는 반복 업무를 Python으로 자동화합니다.",
  },
  {
    title: "SwiftUI로 첫 iOS 앱 출시하기",
    tags: ["SwiftUI"],
    audience: "앱 개발 입문자",
    format: "오프라인 · 8주",
    description: "SwiftUI 기본기부터 App Store 출시까지 한 개의 앱을 끝까지 만듭니다.",
  },
];

// 예시 프로젝트 목록
export const projects: Project[] = [
  {
    title: "DemoBoard",
    description: "Next.js와 shadcn/ui, PostgreSQL로 만든 게시판 데모. 에이전틱코딩 강의 실습용.",
    stack: ["Next.js", "shadcn/ui", "PostgreSQL"],
  },
  {
    title: "DemoPort",
    description: "지금 보고 계신 강사 프로필 사이트. PRD 작성부터 구현까지 AI와 함께 만들었습니다.",
    stack: ["Next.js", "Tailwind CSS", "TypeScript"],
  },
  {
    title: "Python 자동화 예제 모음",
    description: "강의에서 사용하는 파일 정리, 엑셀 리포트, 웹 수집 자동화 스크립트 모음.",
    stack: ["Python"],
  },
];

export const navItems = [
  { href: "#about", label: "소개" },
  { href: "#expertise", label: "강의 분야" },
  { href: "#courses", label: "강의" },
  { href: "#projects", label: "프로젝트" },
  { href: "#contact", label: "연락처" },
];
