import { Link } from "@tanstack/react-router";
import { card, cardGrid, iconLink, Loading, Screen, SectionNav, TopBar } from "@learnlang/ui";
import type { Lang, SessionSummary } from "../../../../packages/contracts/src/index.ts";
import { Transcript } from "../features/call/transcript-view.tsx";
import { useHistory, useSession } from "../features/history/queries.ts";
import { PracticeNav, tabs } from "../features/nav/tabs.tsx";
import { LANG_NAMES } from "../features/preferences/names.ts";

const DATE = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short" });

const describe = (s: SessionSummary) =>
  `${LANG_NAMES[s.lang]} · ${DATE.format(s.startedAt)} · ${Math.max(1, Math.round(s.seconds / 60))} นาที`;

export function History({ lang }: { lang: Lang }) {
  const history = useHistory();
  return (
    <Screen wide nav={tabs}>
      <TopBar focus title="พูด" />
      <SectionNav label="หมวดพูด"><PracticeNav lang={lang} /></SectionNav>
      <div className="grid gap-4">
        <Loading pending={history.isPending} error={history.error?.message} />
        {history.data?.length === 0 && <p>ยังไม่มีบทสนทนา เริ่มคุยแล้วจะแสดงที่นี่</p>}
        <ul className={`${cardGrid} gap-2 pb-4`}>
          {history.data?.map((s, i) => (
            <li key={s.id} className="rise" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
              <Link to="/history/$sessionId" params={{ sessionId: s.id }} search={{ lang }} className={`${card} flex items-center gap-3 transition-[scale] duration-(--motion-fast) active:scale-98 motion-reduce:active:scale-100`}>
                <span aria-hidden="true" className="grid size-12 shrink-0 place-content-center rounded-full border border-line font-semibold">{s.lang === "ko-KR" ? "한" : "EN"}</span>
                <span className="grid">
                  <strong>{s.title}</strong>
                  <small className="text-muted">{describe(s)}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Screen>
  );
}

export function HistoryDetail({ sessionId, lang }: { sessionId: string; lang: Lang }) {
  const session = useSession(sessionId);
  return (
    <Screen fixed nav={tabs}>
      <TopBar
        focus
        title={session.data?.title ?? "บทสนทนา"}
        start={<Link to="/history" search={{ lang }} className={iconLink} aria-label="กลับไปรายการประวัติ">‹</Link>}
        end={<span />}
      />
      <Loading pending={session.isPending} error={session.error?.message} />
      {session.data && (
        <>
          <p className="text-muted">{describe(session.data)}</p>
          <Transcript lines={session.data.turns.map(({ speaker, text }) => ({ speaker, text, open: false }))} />
        </>
      )}
    </Screen>
  );
}
