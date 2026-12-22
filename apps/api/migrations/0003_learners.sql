-- Tables of Better Auth 1.7, as its own migrator writes them.
create table "auth_user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" integer not null, "image" text, "createdAt" date not null, "updatedAt" date not null);
create table "auth_session" ("id" text not null primary key, "expiresAt" date not null, "token" text not null unique, "createdAt" date not null, "updatedAt" date not null, "ipAddress" text, "userAgent" text, "userId" text not null references "auth_user" ("id") on delete cascade);
create table "auth_account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "auth_user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" date, "refreshTokenExpiresAt" date, "scope" text, "password" text, "createdAt" date not null, "updatedAt" date not null);
create table "auth_verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" date not null, "createdAt" date not null, "updatedAt" date not null);
create index "auth_session_userId_idx" on "auth_session" ("userId");
create index "auth_account_userId_idx" on "auth_account" ("userId");
create index "auth_verification_identifier_idx" on "auth_verification" ("identifier");

-- NULL owner: a built-in scenario, or data from before sign-in that the first learner takes over.
ALTER TABLE scenarios ADD COLUMN learner_id TEXT REFERENCES auth_user(id);
ALTER TABLE sessions ADD COLUMN learner_id TEXT REFERENCES auth_user(id);
CREATE INDEX sessions_learner ON sessions(learner_id, started_at DESC);

CREATE TABLE preferences (
  learner_id TEXT PRIMARY KEY REFERENCES auth_user(id) ON DELETE CASCADE,
  data TEXT NOT NULL
);
