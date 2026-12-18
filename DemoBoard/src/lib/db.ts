import "server-only";
import { neon } from "@neondatabase/serverless";

/* ---------- 연결 ---------- */

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL 환경변수가 설정되지 않았습니다 (.env 확인).");
}
const sql = neon(url);

/* ---------- 스키마 (처음 사용할 때 1회 자동 생성) ---------- */

let schemaReady: Promise<void> | null = null;

function ensureSchema() {
  schemaReady ??= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        username      VARCHAR(20) NOT NULL,
        password_hash TEXT NOT NULL,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_idx ON users (lower(username))`;
    await sql`
      CREATE TABLE IF NOT EXISTS posts (
        id          SERIAL PRIMARY KEY,
        title       VARCHAR(100) NOT NULL,
        content     TEXT NOT NULL,
        author_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        author_name VARCHAR(20) NOT NULL,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
    await sql`
      CREATE TABLE IF NOT EXISTS comments (
        id          SERIAL PRIMARY KEY,
        post_id     INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
        content     TEXT NOT NULL,
        author_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        author_name VARCHAR(20) NOT NULL,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
    await sql`CREATE INDEX IF NOT EXISTS comments_post_id_idx ON comments (post_id)`;
  })().catch((e) => {
    schemaReady = null; // 실패하면 다음 요청에서 다시 시도
    throw e;
  });
  return schemaReady;
}

/* ---------- 타입 ---------- */

export type User = {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: string;
};

export type Post = {
  id: number;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
};

export type Comment = {
  id: number;
  postId: number;
  content: string;
  authorId: string;
  authorName: string;
  createdAt: string;
};

export type PostSummary = Post & { commentCount: number };

type Row = Record<string, unknown>;

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : new Date(String(v)).toISOString());

const toUser = (r: Row): User => ({
  id: r.id as string,
  username: r.username as string,
  passwordHash: r.password_hash as string,
  createdAt: iso(r.created_at),
});

const toPost = (r: Row): Post => ({
  id: Number(r.id),
  title: r.title as string,
  content: r.content as string,
  authorId: r.author_id as string,
  authorName: r.author_name as string,
  createdAt: iso(r.created_at),
  updatedAt: iso(r.updated_at),
});

const toComment = (r: Row): Comment => ({
  id: Number(r.id),
  postId: Number(r.post_id),
  content: r.content as string,
  authorId: r.author_id as string,
  authorName: r.author_name as string,
  createdAt: iso(r.created_at),
});

/* ---------- Users ---------- */

export async function findUserByUsername(username: string) {
  await ensureSchema();
  const rows = await sql`SELECT * FROM users WHERE lower(username) = lower(${username}) LIMIT 1`;
  return rows[0] ? toUser(rows[0]) : undefined;
}

export async function findUserById(id: string) {
  await ensureSchema();
  const rows = await sql`SELECT * FROM users WHERE id = ${id}::uuid LIMIT 1`;
  return rows[0] ? toUser(rows[0]) : undefined;
}

/** 이미 있는 아이디(대소문자 무시)면 null */
export async function createUser(username: string, passwordHash: string) {
  await ensureSchema();
  const rows = await sql`
    INSERT INTO users (username, password_hash)
    VALUES (${username}, ${passwordHash})
    ON CONFLICT DO NOTHING
    RETURNING *`;
  return rows[0] ? toUser(rows[0]) : null;
}

/* ---------- Posts ---------- */

export async function listPosts(opts: { page: number; pageSize: number; query?: string }) {
  await ensureSchema();
  const q = opts.query?.trim() ?? "";
  // LIKE 특수문자(%, _, \) 이스케이프
  const pattern = `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;

  const [{ total }] = await sql`
    SELECT count(*)::int AS total FROM posts
    WHERE ${q} = '' OR title ILIKE ${pattern} OR content ILIKE ${pattern} OR author_name ILIKE ${pattern}`;

  const totalPages = Math.max(1, Math.ceil(Number(total) / opts.pageSize));
  const page = Math.min(Math.max(1, opts.page), totalPages);
  const offset = (page - 1) * opts.pageSize;

  const rows = await sql`
    SELECT p.*, (SELECT count(*)::int FROM comments c WHERE c.post_id = p.id) AS comment_count
    FROM posts p
    WHERE ${q} = '' OR p.title ILIKE ${pattern} OR p.content ILIKE ${pattern} OR p.author_name ILIKE ${pattern}
    ORDER BY p.id DESC
    LIMIT ${opts.pageSize} OFFSET ${offset}`;

  const items: PostSummary[] = rows.map((r) => ({ ...toPost(r), commentCount: Number(r.comment_count) }));
  return { items, total: Number(total), page, totalPages };
}

export async function getPost(id: number) {
  await ensureSchema();
  const [postRows, commentRows] = await Promise.all([
    sql`SELECT * FROM posts WHERE id = ${id}`,
    sql`SELECT * FROM comments WHERE post_id = ${id} ORDER BY id ASC`,
  ]);
  if (!postRows[0]) return null;
  return { post: toPost(postRows[0]), comments: commentRows.map(toComment) };
}

export async function createPost(input: { title: string; content: string; authorId: string; authorName: string }) {
  await ensureSchema();
  const rows = await sql`
    INSERT INTO posts (title, content, author_id, author_name)
    VALUES (${input.title}, ${input.content}, ${input.authorId}::uuid, ${input.authorName})
    RETURNING *`;
  return toPost(rows[0]);
}

/** 작성자 본인일 때만 수정. 성공 여부를 반환한다. */
export async function updatePost(id: number, authorId: string, input: { title: string; content: string }) {
  await ensureSchema();
  const rows = await sql`
    UPDATE posts SET title = ${input.title}, content = ${input.content}, updated_at = now()
    WHERE id = ${id} AND author_id = ${authorId}::uuid
    RETURNING id`;
  return rows.length > 0;
}

/** 작성자 본인일 때만 삭제 (댓글은 CASCADE로 함께 삭제) */
export async function deletePost(id: number, authorId: string) {
  await ensureSchema();
  const rows = await sql`DELETE FROM posts WHERE id = ${id} AND author_id = ${authorId}::uuid RETURNING id`;
  return rows.length > 0;
}

/* ---------- Comments ---------- */

export async function createComment(input: { postId: number; content: string; authorId: string; authorName: string }) {
  await ensureSchema();
  const rows = await sql`
    INSERT INTO comments (post_id, content, author_id, author_name)
    SELECT ${input.postId}, ${input.content}, ${input.authorId}::uuid, ${input.authorName}
    WHERE EXISTS (SELECT 1 FROM posts WHERE id = ${input.postId})
    RETURNING *`;
  return rows[0] ? toComment(rows[0]) : null;
}

export async function deleteComment(id: number, authorId: string) {
  await ensureSchema();
  const rows = await sql`DELETE FROM comments WHERE id = ${id} AND author_id = ${authorId}::uuid RETURNING id`;
  return rows.length > 0;
}
