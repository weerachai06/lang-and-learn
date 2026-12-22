CREATE TABLE scenarios (
  id TEXT PRIMARY KEY,
  lang TEXT NOT NULL CHECK (lang IN ('en-US', 'ko-KR')),
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  situation TEXT NOT NULL,
  user_role TEXT NOT NULL,
  ai_role TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('builtin', 'custom')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO scenarios (id, lang, category, title, situation, user_role, ai_role, source) VALUES
  ('builtin-immigration-en-US', 'en-US', 'immigration', 'ตอบคำถาม ตม.', 'Arrival hall at an airport. The officer checks why the traveller is visiting and how long they will stay.', 'Tourist arriving in the country', 'Immigration officer', 'builtin'),
  ('builtin-immigration-ko-KR', 'ko-KR', 'immigration', 'ตอบคำถาม ตม.', 'Arrival hall at Incheon airport. The officer checks why the traveller is visiting and how long they will stay.', 'Tourist arriving in Korea', 'Immigration officer', 'builtin'),
  ('builtin-concert-en-US', 'en-US', 'concert', 'ไปคอนเสิร์ต', 'Outside a concert venue. The fan needs help with tickets, entry and merchandise.', 'Fan attending the concert', 'Venue staff', 'builtin'),
  ('builtin-concert-ko-KR', 'ko-KR', 'concert', 'ไปคอนเสิร์ต', 'Outside a K-pop concert venue in Seoul. The fan needs help with tickets, entry and merchandise.', 'Fan attending the concert', 'Venue staff', 'builtin'),
  ('builtin-daily-en-US', 'en-US', 'daily', 'ชีวิตประจำวัน', 'A chance meeting outside your homes. Everyday small talk.', 'Someone who lives next door', 'Friendly neighbour', 'builtin'),
  ('builtin-daily-ko-KR', 'ko-KR', 'daily', 'ชีวิตประจำวัน', 'A chance meeting outside your homes in Seoul. Everyday small talk.', 'Someone who lives next door', 'Friendly neighbour', 'builtin');
