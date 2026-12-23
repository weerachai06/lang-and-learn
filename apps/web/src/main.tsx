import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from "@tanstack/react-router";
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { LANGS, type Lang } from "../../../packages/contracts/src/index.ts";
import { Screen, Status, Toaster, Alert } from "@learnlang/ui";
import { SignedOutError } from "./api.ts";
import { ME, useMe } from "./features/auth/queries.ts";
import { resetCall } from "./features/call/controller.ts";
import { usePreferences, usePreferencesQuery } from "./features/preferences/queries.ts";
import { Call } from "./routes/call.tsx";
import { History, HistoryDetail } from "./routes/history.tsx";
import { Home } from "./routes/home.tsx";
import { Login } from "./routes/login.tsx";
import { NewScenario } from "./routes/new-scenario.tsx";
import { Profile } from "./routes/profile.tsx";
import { ResetPassword } from "./routes/reset-password.tsx";
import { Share } from "./routes/share.tsx";
import { VideoScreen } from "./routes/video.tsx";
import { NewVideo, Videos } from "./routes/videos.tsx";
import "@learnlang/ui/fonts";
import "./style.css";

const readLang = (search: Record<string, unknown>): { lang?: Lang } => {
  const lang = LANGS.find((value) => value === search.lang);
  return lang ? { lang } : {};
};
/** A screen without a language in its address uses the learner's own. */
const useLang = (fromSearch?: Lang): Lang => {
  const [preferences] = usePreferences();
  return fromSearch ?? preferences.lang;
};

/** Every screen is behind the sign-in, so none of them has to think about it. */
function Gate() {
  const me = useMe();
  const preferences = usePreferencesQuery(!!me.data);
  // A sign-in that ends during a call must also release the mic.
  useEffect(() => {
    if (me.data === null) resetCall();
  }, [me.data]);

  if (me.data === null) return <Login />;
  if (me.data && preferences.data) return <Outlet />;
  const problem = me.error ?? preferences.error;
  // Offline, a first request fails and a later one is held back. Both are asked again on reconnecting.
  const offline = !navigator.onLine || me.fetchStatus === "paused" || preferences.fetchStatus === "paused";
  return (
    <Screen>
      {problem && !offline ? <Alert className="py-4">{problem.message}</Alert> : <Status className="py-4">{offline ? "ออฟไลน์อยู่ ต่ออินเทอร์เน็ตแล้วแอปจะโหลดต่อเอง" : "กำลังโหลด…"}</Status>}
    </Screen>
  );
}

const root = createRootRoute({ component: Outlet });
const app = createRoute({ getParentRoute: () => root, id: "app", component: Gate });
const share = createRoute({
  getParentRoute: () => root,
  path: "/share/$shareId",
  component: () => <Share shareId={share.useParams().shareId} />,
});
// Where the link in a reset mail ends up. Public: whoever forgot the password cannot sign in.
const resetPassword = createRoute({
  getParentRoute: () => root,
  path: "/reset-password",
  validateSearch: (search: Record<string, unknown>): { token?: string } => (typeof search.token === "string" ? { token: search.token } : {}),
  component: () => <ResetPassword token={resetPassword.useSearch().token} />,
});
const home = createRoute({
  getParentRoute: () => app,
  path: "/",
  validateSearch: readLang,
  component: () => <Home lang={useLang(home.useSearch().lang)} />,
});
const newScenario = createRoute({
  getParentRoute: () => app,
  path: "/new",
  validateSearch: readLang,
  component: () => <NewScenario lang={useLang(newScenario.useSearch().lang)} />,
});
const call = createRoute({
  getParentRoute: () => app,
  path: "/call/$sessionId",
  // Leaving the call screen, by button or by Back, releases the mic.
  onLeave: resetCall,
  component: () => <Call sessionId={call.useParams().sessionId} />,
});

const history = createRoute({
  getParentRoute: () => app,
  path: "/history",
  validateSearch: readLang,
  component: () => <History lang={useLang(history.useSearch().lang)} />,
});
const historyDetail = createRoute({
  getParentRoute: () => app,
  path: "/history/$sessionId",
  validateSearch: readLang,
  component: () => <HistoryDetail sessionId={historyDetail.useParams().sessionId} lang={useLang(historyDetail.useSearch().lang)} />,
});

const profile = createRoute({ getParentRoute: () => app, path: "/me", component: Profile });

const videos = createRoute({ getParentRoute: () => app, path: "/videos", component: Videos });
const newVideo = createRoute({ getParentRoute: () => app, path: "/videos/new", component: NewVideo });
const video = createRoute({
  getParentRoute: () => app,
  path: "/videos/$videoId",
  component: () => <VideoScreen key={video.useParams().videoId} videoId={video.useParams().videoId} />,
});

const router = createRouter({ routeTree: root.addChildren([share, resetPassword, app.addChildren([home, newScenario, call, history, historyDetail, profile, videos, newVideo, video])]), defaultViewTransition: {
    types: ({ fromLocation, toLocation, pathChanged }) => {
      // Tabs switch at once. Only going into a screen, or back out of it, slides.
      const depth = (path: string) => (/^\/((history|videos|call)\/|new$)/.test(path) ? 1 : 0);
      const step = pathChanged && fromLocation ? depth(toLocation.pathname) - depth(fromLocation.pathname) : 0;
      return step ? [step > 0 ? "forward" : "backward"] : false;
    },
  },
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

// Any request can find the sign-in gone; the gate then shows the sign-in screen.
const onError = (error: Error) => {
  if (error instanceof SignedOutError) queryClient.setQueryData(ME, null);
};
const queryClient = new QueryClient({ queryCache: new QueryCache({ onError }), mutationCache: new MutationCache({ onError }) });

// Offline copies of the page and its files. Refused on the LAN, whose certificate is self-signed.
navigator.serviceWorker?.register("/sw.js").catch(() => {});

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <RouterProvider router={router} />
    <Toaster />
  </QueryClientProvider>,
);
