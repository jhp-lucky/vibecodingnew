# DemoBoard

Next.js 16 (App Router) + TypeScript + shadcn/ui(Tailwind CSS v4) 로 만든 게시판 데모입니다.

## 기능

- **회원가입 / 로그인 / 로그아웃**: 아이디 + 비밀번호만 사용
  - 아이디: 영문·숫자·`_` 4~20자, 비밀번호: 6~64자
  - 비밀번호는 bcrypt 해시로 저장, 세션은 HMAC 서명된 httpOnly 쿠키(7일)
- **게시판**: 목록(페이지네이션·검색), 글쓰기, 상세, 수정, 삭제
- **댓글**: 작성 / 삭제
- 글·댓글 작성은 로그인 필요, 수정·삭제는 작성자 본인만 가능

## 실행

```bash
npm install
npm run dev
```

http://localhost:3000 접속.

환경변수 파일 두 개가 필요합니다 (둘 다 git 에서 제외됨).

```
# .env — Neon PostgreSQL 접속 주소
DATABASE_URL="postgresql://..."

# .env.local — 세션 서명용 비밀키
SESSION_SECRET=임의의_긴_문자열
```

## 데이터 저장

[Neon](https://neon.tech) PostgreSQL 에 저장합니다 (`@neondatabase/serverless` 드라이버).
`users`, `posts`, `comments` 테이블은 서버가 처음 DB 에 접근할 때 자동으로 생성됩니다.

## 구조

```
src/
  app/
    page.tsx                 게시글 목록
    login/, signup/          로그인 · 회원가입
    posts/new/               글쓰기
    posts/[id]/              상세 + 댓글
    posts/[id]/edit/         수정
    actions/auth.ts          인증 Server Actions
    actions/posts.ts         게시글/댓글 Server Actions
  components/                헤더, 폼 컴포넌트, shadcn/ui (ui/)
  lib/
    db.ts                    Neon PostgreSQL 쿼리 · 스키마
    session.ts               쿠키 세션
    auth.ts                  현재 사용자 조회
```
