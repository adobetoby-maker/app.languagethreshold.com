import { useState, useSyncExternalStore } from "react";
import { CheckCircle2, Download, ExternalLink, PlayCircle, Smartphone, X } from "lucide-react";
import {
  getPwaInstallServerSnapshot,
  getPwaInstallSnapshot,
  promptPwaInstall,
  subscribePwaInstall,
} from "@/lib/pwa-install";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const HELP_URL = "https://languagethreshold.com/support";
const HELP_MEDIA = "https://languagethreshold.com/help/install";

const INSTALL_GUIDES = {
  ios: {
    intro: "Open app.languagethreshold.com in Safari, then follow these steps.",
    steps: [
      "Tap the menu button at the bottom, left of the address. (On older iPhones, skip to step 2.)",
      "Tap Share.",
      "Tap View More if needed, then tap Add to Home Screen.",
      "Leave Open as Web App on if shown, then tap Add.",
      "Open the new Lang Threshold icon and sign in once with your work email.",
    ],
    stills: [
      { n: "03", alt: "Tap Share" },
      { n: "05", alt: "Tap Add to Home Screen" },
      { n: "06", alt: "Tap Add" },
    ],
  },
  android: {
    intro:
      "Open app.languagethreshold.com in Chrome. You can use the installer below if available, or follow these steps.",
    steps: [
      "Tap the three dots at the top right of Chrome.",
      "Tap Add to Home screen (it may say Install app).",
      "Tap Install.",
      "If you see one more box, tap Add to home screen.",
      "Open the new Lang Threshold icon and sign in with your work email.",
    ],
    stills: [
      { n: "05", alt: "Tap the three dots" },
      { n: "06", alt: "Tap Add to Home screen" },
      { n: "07", alt: "Tap Install" },
    ],
  },
} as const;

function isAndroidBrowser() {
  return typeof navigator !== "undefined" && /android/i.test(navigator.userAgent);
}

function InstallSteps({ platform }: { platform: keyof typeof INSTALL_GUIDES }) {
  const guide = INSTALL_GUIDES[platform];
  const [showVideo, setShowVideo] = useState(false);
  const videoUrl = `${HELP_MEDIA}/${platform}-setup.mp4`;
  return (
    <div className="space-y-4">
      <p>{guide.intro}</p>
      <ol className="space-y-2.5">
        {guide.steps.map((step, index) => (
          <li key={step} className="flex gap-3">
            <span className="font-mono text-gold">{index + 1}</span>
            <span className="text-foreground">{step}</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-expanded={showVideo}
          onClick={() => setShowVideo((open) => !open)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-gold px-4 text-sm font-semibold text-midnight"
        >
          <PlayCircle className="h-4 w-4" aria-hidden />
          {showVideo ? "Hide setup video" : "Watch the setup video"}
        </button>
        <a
          href={`${HELP_URL}#install`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-gold/50 px-4 text-sm font-semibold text-gold"
        >
          Every step with pictures <ExternalLink className="h-3.5 w-3.5" aria-hidden />
        </a>
      </div>
      {showVideo && (
        <div className="space-y-2">
          <video
            className="mx-auto max-h-[55dvh] w-full rounded-lg bg-black"
            controls
            playsInline
            preload="metadata"
            aria-label={platform === "ios" ? "iPhone setup video" : "Android setup video"}
            src={videoUrl}
          />
          <a href={videoUrl} target="_blank" rel="noreferrer" className="text-gold underline">
            Open video in a new tab
          </a>
        </div>
      )}
      <div className="grid grid-cols-3 gap-2">
        {guide.stills.map((still) => (
          <a key={still.n} href={`${HELP_URL}#install`} target="_blank" rel="noreferrer">
            <img
              src={`${HELP_MEDIA}/${platform}-${still.n}.jpg`}
              alt={still.alt}
              width={540}
              height={960}
              loading="lazy"
              className="h-auto w-full rounded-lg border border-border/60"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          </a>
        ))}
      </div>
    </div>
  );
}

export function PwaInstallControl({
  variant = "row",
  onDismiss,
}: {
  variant?: "row" | "card" | "banner";
  onDismiss?: () => void;
}) {
  const install = useSyncExternalStore(
    subscribePwaInstall,
    getPwaInstallSnapshot,
    getPwaInstallServerSnapshot,
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [installing, setInstalling] = useState(false);

  const android = isAndroidBrowser();

  const startInstall = async (fromGuide = false) => {
    if (
      install.installed ||
      install.ios ||
      (android && !fromGuide) ||
      !install.installPromptReady
    ) {
      setDialogOpen(true);
      return;
    }

    setInstalling(true);
    const outcome = await promptPwaInstall().catch(() => "unavailable" as const);
    setInstalling(false);
    if (outcome === "unavailable") setDialogOpen(true);
    if (outcome === "accepted") setDialogOpen(false);
  };

  const label = install.installed
    ? "App installed"
    : installing
      ? "Opening installer…"
      : install.ios
        ? "Install on iPhone"
        : "Install app";

  if (variant === "banner" && install.installed) return null;

  return (
    <>
      {variant === "banner" ? (
        <aside
          aria-label="Install mobile app"
          className="flex shrink-0 items-center gap-2 border-b border-gold/30 bg-card px-4 py-2"
        >
          <p className="min-w-0 flex-1 text-sm leading-snug text-foreground">
            Put Language Threshold on your home screen.
          </p>
          <button
            type="button"
            onClick={() => void startInstall()}
            disabled={installing}
            className="min-h-11 shrink-0 rounded-xl bg-gold px-3 text-sm font-semibold text-midnight disabled:cursor-wait"
          >
            {installing ? "Opening…" : "Install app"}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss install suggestion"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </aside>
      ) : variant === "card" ? (
        <section className="mb-4 overflow-hidden rounded-2xl border border-gold/30 bg-gold/5">
          <div className="flex items-center gap-2 border-b border-gold/20 px-5 py-4">
            <Smartphone className="h-4 w-4 text-gold" />
            <h2 className="text-sm font-semibold text-foreground">Install Language Threshold</h2>
          </div>
          <div className="px-5 py-4">
            <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
              {install.installed
                ? "Language Threshold is running as an installed app on this device."
                : "Add it to your Home Screen for a full-screen app window and faster return to practice."}
            </p>
            <button
              type="button"
              onClick={() => void startInstall()}
              disabled={installing}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-midnight transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
            >
              {install.installed ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {label}
            </button>
          </div>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => void startInstall()}
          disabled={installing}
          className="mt-3 flex min-h-12 w-full items-center justify-between rounded-xl border-2 border-gold/40 bg-gold/10 px-4 py-3 text-left transition-colors hover:border-gold/70 disabled:cursor-wait disabled:opacity-60"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-gold">
            {install.installed ? (
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.8} />
            ) : (
              <Download className="h-4 w-4" strokeWidth={1.8} />
            )}
            {label}
          </span>
          <span className="max-w-[46%] text-right text-[10px] leading-tight text-muted-foreground">
            {install.installed ? "Home Screen app is ready" : "Home Screen · full-screen app"}
          </span>
        </button>
      )}

      <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <AlertDialogContent className="max-h-[92dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl border-gold/35">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {install.installed
                ? "Language Threshold is installed"
                : install.ios
                  ? "Install on your iPhone"
                  : "Install Language Threshold"}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4 text-left leading-relaxed">
                {install.installed ? (
                  <p>Open Language Threshold from its icon on your Home Screen or app launcher.</p>
                ) : install.ios || android ? (
                  <InstallSteps platform={install.ios ? "ios" : "android"} />
                ) : (
                  <p>
                    Your browser did not offer the one-tap installer. Open its menu and choose
                    Install app or Add to Home Screen. On a phone,{" "}
                    <a
                      className="text-gold underline"
                      href={`${HELP_URL}#install`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      follow the step-by-step guide with pictures and video
                    </a>
                    .
                  </p>
                )}
                {!install.installed && (
                  <p className="rounded-xl border border-border/60 bg-muted/30 px-3 py-2.5 text-xs">
                    Installing changes how the app opens; it does not change your account, progress,
                    microphone, voice quality, or AI response speed.
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
            {android && install.installPromptReady && !install.installed && (
              <button
                type="button"
                disabled={installing}
                className="min-h-11 rounded-xl bg-gold px-4 text-sm font-semibold text-midnight"
                onClick={() => void startInstall(true)}
              >
                {installing ? "Opening installer…" : "Install on this device"}
              </button>
            )}
            {install.ios && !install.installed && (
              <AlertDialogAction asChild>
                <a href="https://app.languagethreshold.com" target="_blank" rel="noreferrer">
                  Open app link <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                </a>
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
