  -- Supabase 대시보드 → SQL Editor 에 붙여넣고 Run
-- 방명록 테이블
create table if not exists guestbook (
  id         bigint generated always as identity primary key,
  name       varchar(20)  not null,          -- 손님 이름
  message    varchar(200) not null,          -- 한마디
  ip         text,                           -- 스팸 방지용 (화면엔 안 나감)
  created_at timestamptz default now()
);

-- RLS(행 단위 보안) 켜기: anon 키로는 아무것도 못 하게. 서버는 service_role 키라 RLS 무시하고 접근 가능
alter table guestbook enable row level security;

-- 사진 벽 (소파 → 루멕 필터 사진 → 올리기)
-- 사진 파일은 Storage 'photos' 버킷에, 표에는 파일 이름 + 한마디만
create table if not exists photos (
  id         bigint generated always as identity primary key,
  path       text not null,                  -- Storage 안 파일 이름
  message    varchar(20),                    -- 한마디 (사진에도 찍혀 있음. 사장님 확인용)
  ip         text,                           -- 스팸 방지용 (화면엔 안 나감)
  created_at timestamptz default now()
);
alter table photos enable row level security;

-- 벽에 붙인 자리 (벽 전체 기준 %, 사진 가운데 점). 찍은 사람이 올릴 때 정하고 그 뒤로는 안 바뀜
-- (이미 위 표를 만든 뒤라도 이 줄만 다시 Run 하면 칸이 추가됨)
alter table photos add column if not exists x real not null default 50;
alter table photos add column if not exists y real not null default 50;

-- 찍은 사람 삭제용 비밀 번호표. 올릴 때 서버가 만들어 올린 브라우저에만 줌 (화면엔 안 나감)
alter table photos add column if not exists owner_token text;

-- 도감 번호 (No.001 = 1). 등록할 때 서버가 "가장 앞의 빈 번호"를 줌. 지우면 그 번호는 비고, 다음 등록이 채움
-- 같은 번호 두 장 못 들어가게 unique. 이미 있던 사진은 올린 순서대로 1, 2, 3… 번호 매김
-- (x·y 칸은 예전 '벽에 자유 배치' 때 쓰던 것. 이제 안 씀)
alter table photos add column if not exists slot int;
update photos set slot = sub.rn
  from (select id, row_number() over (order by id) as rn from photos) sub
  where photos.id = sub.id and photos.slot is null;
create unique index if not exists photos_slot_key on photos (slot);

-- 사진 저장소(버킷). public = 주소만 알면 누구나 볼 수 있음 (벽에 걸린 사진이니까). 올리기·지우기는 서버만
insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
on conflict (id) do nothing;

-- 바 선물 상자 게임(우주 유영) 기록 (2026-12-01) — 판마다 기록이 다 쌓임. 순위표는 아래 santa_best 로
create table if not exists santa_scores (
  id         bigint generated always as identity primary key,
  name       varchar(10) not null,           -- 닉네임 (10자까지)
  score_ms   int not null,                   -- 버틴 시간 (천분의 1초, 12.34초 = 12340)
  ip         text,                           -- 도배 방지용 (화면엔 안 나감)
  created_at timestamptz default now()
);
alter table santa_scores enable row level security;
create index if not exists santa_scores_name_score on santa_scores (name, score_ms desc);
create index if not exists santa_scores_ip_time on santa_scores (ip, created_at);

-- 닉네임마다 가장 좋은 기록 한 줄 (같은 기록이면 먼저 세운 것). security_invoker = 위 표의 RLS 를 그대로 따름 → 서버만 읽음
create or replace view santa_best with (security_invoker = true) as
  select distinct on (name) name, score_ms, created_at
  from santa_scores
  order by name, score_ms desc, created_at;

-- 사진첩 그림판 그림 (2026-12-04 사장님 "그림판 그림 저장 → 그림 폴더, 모두 공유")
-- 그림 파일(png)은 Storage 'drawings' 버킷에, 표에는 파일 이름 + 그림 이름만. 지우기 = 사장님(ADMIN_KEY) 또는 그린 사람(owner_token)
create table if not exists drawings (
  id         bigint generated always as identity primary key,
  path       text not null,                  -- Storage 안 파일 이름
  name       varchar(20) not null,           -- 그림 이름 (저장할 때 손님이 적음, 그림 폴더에 "이름.png" 로 나옴)
  ip         text,                           -- 도배 방지용 (화면엔 안 나감)
  owner_token text,                          -- 그린 사람만 아는 비밀 번호표 (직접 지울 때, 화면엔 안 나감)
  created_at timestamptz default now()
);
alter table drawings add column if not exists owner_token text; -- 이 부분을 먼저 Run 한 적이 있어도 칸이 생기게
alter table drawings enable row level security;
create index if not exists drawings_ip_time on drawings (ip, created_at);

-- 그림 저장소(버킷). public = 주소만 알면 누구나 볼 수 있음 (그림 폴더에 걸리니까). 올리기·지우기는 서버만
insert into storage.buckets (id, name, public) values ('drawings', 'drawings', true)
on conflict (id) do nothing;

-- 사진첩 카메라로 찍은 사진 (2026-12-04 사장님 "카메라로 찍은 사진은 visitors 에 저장")
-- 사진 파일(jpg)은 Storage 'visitors' 버킷에, 표에는 파일 이름만. 지우기 = 사장님(ADMIN_KEY) 또는 찍은 사람(owner_token)
create table if not exists visitor_photos (
  id         bigint generated always as identity primary key,
  path       text not null,                  -- Storage 안 파일 이름
  ip         text,                           -- 도배 방지용 (화면엔 안 나감)
  owner_token text,                          -- 찍은 사람만 아는 비밀 번호표 (직접 지울 때, 화면엔 안 나감)
  created_at timestamptz default now()
);
alter table visitor_photos add column if not exists owner_token text;
alter table visitor_photos enable row level security;
create index if not exists visitor_photos_ip_time on visitor_photos (ip, created_at);

insert into storage.buckets (id, name, public) values ('visitors', 'visitors', true)
on conflict (id) do nothing;

-- 작업대 지뢰 찾기 기록 (2026-12-04 사장님 "닷지게임처럼 기록 경쟁") — 판마다 기록이 다 쌓임. 순위표는 아래 mines_best 로
-- level = 0 초급 · 1 중급 · 2 고급 (단계마다 따로 순위), 빠를수록 위
create table if not exists mines_scores (
  id         bigint generated always as identity primary key,
  level      smallint not null,              -- 0 초급 · 1 중급 · 2 고급
  name       varchar(10) not null,           -- 닉네임 (10자까지)
  score_ms   int not null,                   -- 깬 시간 (천분의 1초, 12.34초 = 12340)
  ip         text,                           -- 도배 방지용 (화면엔 안 나감)
  created_at timestamptz default now()
);
alter table mines_scores enable row level security;
create index if not exists mines_scores_level_name on mines_scores (level, name, score_ms);
create index if not exists mines_scores_ip_time on mines_scores (ip, created_at);

-- 단계·닉네임마다 가장 빠른 기록 한 줄 (같은 기록이면 먼저 세운 것). security_invoker = 위 표의 RLS 그대로 → 서버만 읽음
create or replace view mines_best with (security_invoker = true) as
  select distinct on (level, name) level, name, score_ms, created_at
  from mines_scores
  order by level, name, score_ms, created_at;
