"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { clearPanelData } from "@/lib/panel/store";
import {
  AlertCircle,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Languages,
  RotateCcw,
  ShieldCheck,
  Store,
  UserRound,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChefHat,
  Coffee,
  Bike,
  Croissant,
  Database,
  Loader2,
  Pizza,
  Sandwich,
  Truck,
  UtensilsCrossed,
  Wine
} from "lucide-react";
import clsx from "clsx";
import { Field, OptionCard, StepProgress, StepRail, TextInput } from "@/components/installer/ui";
import { type DataProvider, isProviderConfigured } from "@/lib/providers";
import {
  businessTypes,
  canFinish,
  clearState,
  copy,
  defaultState,
  getInstalledAt,
  isStepValid,
  languages,
  loadSavedState,
  providers,
  saveState,
  type BusinessType,
  type InstallState,
  type Language
} from "@/lib/installer";

const TOTAL_STEPS = 4;

const businessIcons: Record<BusinessType, React.ReactNode> = {
  restaurant: <UtensilsCrossed className="h-5 w-5" />,
  cafe: <Coffee className="h-5 w-5" />,
  bar: <Wine className="h-5 w-5" />,
  fastFood: <Sandwich className="h-5 w-5" />,
  pizzeria: <Pizza className="h-5 w-5" />,
  bakery: <Croissant className="h-5 w-5" />,
  foodTruck: <Truck className="h-5 w-5" />,
  darkKitchen: <Bike className="h-5 w-5" />
};
const STEP_LABEL_KEYS = ["stepLanguage", "stepBusiness", "stepCredentials", "stepProvider"] as const;

export function Installer() {
  const [form, setForm] = useState<InstallState>(defaultState);
  const [step, setStep] = useState(0);
  const [installed, setInstalled] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // Plain password is only kept in memory for this session, so it can be downloaded once.
  const [sessionPassword, setSessionPassword] = useState<string | null>(null);

  useEffect(() => {
    const { installed: wasInstalled, state } = loadSavedState();
    setForm(state);
    setInstalled(wasInstalled);
  }, []);

  const t = copy[form.language];
  const stepLabels = STEP_LABEL_KEYS.map((key) => t[key]);
  const providerConfigured = useMemo(() => isProviderConfigured(form.provider), [form.provider]);
  const stepValid = isStepValid(step, form);

  function update<K extends keyof InstallState>(key: K, value: InstallState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function next() {
    if (!stepValid) return;
    setStep((current) => Math.min(current + 1, TOTAL_STEPS - 1));
  }

  function back() {
    setStep((current) => Math.max(current - 1, 0));
  }

  function finish() {
    if (!canFinish(form)) return;
    setSubmitting(true);
    setSessionPassword(form.password);
    saveState(form, true);
    window.setTimeout(() => {
      setSubmitting(false);
      setInstalled(true);
    }, 600);
  }

  function restart() {
    clearState();
    clearPanelData();
    setSessionPassword(null);
    setForm((current) => ({ ...defaultState, language: current.language }));
    setInstalled(false);
    setStep(0);
  }

  if (installed) {
    return (
      <InstalledView
        form={form}
        sessionPassword={sessionPassword}
        providerConfigured={providerConfigured}
        t={t}
        stepLabels={stepLabels}
        onRestart={restart}
      />
    );
  }

  const stepTitles = [t.language, t.businessType, t.credentialsTitle, t.provider];
  const stepHints = [t.languageHint, t.businessHint, t.credentialsHint, t.providerHint];
  const stepOf = t.stepOf.replace("{current}", String(step + 1)).replace("{total}", String(TOTAL_STEPS));
  const isLast = step === TOTAL_STEPS - 1;

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key !== "Enter" || (event.target as HTMLElement).tagName === "BUTTON") return;
    event.preventDefault();
    if (isLast) finish();
    else next();
  }

  return (
    <main
      lang={form.language}
      className="min-h-screen bg-cream text-ink lg:grid lg:grid-cols-[minmax(340px,420px)_1fr]"
    >
      <SidePanel title={t.appTitle} subtitle={t.appSubtitle} step={step} labels={stepLabels} hints={stepHints} />

      {/* Content */}
      <section className="flex min-h-screen flex-col" onKeyDown={handleKeyDown}>
        <div className="px-5 pt-6 sm:px-10 lg:hidden">
          <div className="flex items-center justify-between">
            <Brand />
            <span className="text-xs font-semibold text-stone-500">{stepOf}</span>
          </div>
          <div className="mt-5">
            <StepProgress steps={TOTAL_STEPS} current={step} />
          </div>
        </div>

        <div className="flex flex-1 items-center px-5 py-10 sm:px-10 lg:px-16 lg:py-16">
          <div key={step} className="mx-auto w-full max-w-2xl motion-safe:animate-fade-up">
            <p className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-saffron-deep lg:block">
              {stepOf}
            </p>
            <h2 className="font-display text-3xl font-medium tracking-tight sm:text-[2.5rem] sm:leading-[1.1] lg:mt-3">
              {stepTitles[step]}
            </h2>
            <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-stone-600">{stepHints[step]}</p>

            <div className="mt-9">
              {step === 0 ? <StepLanguage form={form} onSelect={(value) => update("language", value)} /> : null}
              {step === 1 ? <StepBusiness form={form} t={t} onBusiness={update} /> : null}
              {step === 2 ? <StepCredentials form={form} t={t} onChange={update} /> : null}
              {step === 3 ? (
                <StepProvider
                  form={form}
                  t={t}
                  providerConfigured={providerConfigured}
                  onSelect={(value) => update("provider", value)}
                />
              ) : null}
            </div>
          </div>
        </div>

        <footer className="sticky bottom-0 border-t border-stone-200/70 bg-cream/85 px-5 backdrop-blur-md sm:px-10 lg:px-16">
          <div className="mx-auto flex w-full max-w-2xl items-center justify-between py-4">
            <button
              type="button"
              onClick={back}
              className={clsx(
                "inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-stone-600 transition hover:bg-stone-200/60 hover:text-ink",
                step === 0 && "invisible"
              )}
            >
              <ArrowLeft className="h-4 w-4" />
              {t.back}
            </button>

            <button
              type="button"
              onClick={isLast ? finish : next}
              disabled={isLast ? !canFinish(form) || submitting : !stepValid}
              className="group inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-6 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(21,18,15,0.6)] transition hover:bg-black active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:shadow-none"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isLast ? (submitting ? t.installing : t.finish) : t.next}
              {!submitting ? (
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-disabled:translate-x-0" />
              ) : null}
            </button>
          </div>
        </footer>
      </section>
    </main>
  );
}

function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <div className="relative flex items-center gap-3">
      <span
        className={clsx(
          "flex h-10 w-10 items-center justify-center rounded-xl",
          dark ? "bg-saffron text-ink" : "bg-ink text-saffron"
        )}
      >
        <ChefHat className="h-5 w-5" />
      </span>
      <span className={clsx("text-sm font-semibold tracking-tight", dark ? "text-white" : "text-ink")}>
        Sistema Restaurante
      </span>
    </div>
  );
}

function SidePanel({
  title,
  subtitle,
  step,
  labels,
  hints
}: {
  title: string;
  subtitle: string;
  step: number;
  labels: string[];
  hints: string[];
}) {
  return (
    <aside className="relative hidden overflow-hidden bg-ink px-10 py-10 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
      <div aria-hidden className="pointer-events-none absolute -left-28 -top-28 h-80 w-80 rounded-full bg-saffron/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-ember/15 blur-3xl" />
      <div aria-hidden className="bg-dots pointer-events-none absolute inset-0 opacity-[0.06]" />

      <Brand dark />

      <div className="relative mt-14">
        <h1 className="font-display text-[2.6rem] font-medium leading-[1.05] tracking-tight">{title}</h1>
        <p className="mt-4 max-w-xs text-[15px] leading-relaxed text-white/55">{subtitle}</p>
      </div>

      <div className="relative mt-12">
        <StepRail current={step} labels={labels} hints={hints} />
      </div>

      <p className="relative mt-auto pt-10 text-xs text-white/30">Sistema Restaurante · v1.0</p>
    </aside>
  );
}

function StepLanguage({
  form,
  onSelect
}: {
  form: InstallState;
  onSelect: (value: Language) => void;
}) {
  return (
    <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
      {languages.map((item) => (
        <OptionCard
          key={item.id}
          active={form.language === item.id}
          flag={item.flag}
          label={item.label}
          lang={item.id}
          description={item.id === "en" ? undefined : item.english}
          onClick={() => onSelect(item.id)}
        />
      ))}
    </div>
  );
}

function StepBusiness({
  form,
  t,
  onBusiness
}: {
  form: InstallState;
  t: (typeof copy)[Language];
  onBusiness: <K extends keyof InstallState>(key: K, value: InstallState[K]) => void;
}) {
  return (
    <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
      {businessTypes.map((item) => (
        <OptionCard
          key={item.id}
          active={form.businessType === item.id}
          icon={businessIcons[item.id]}
          label={t[item.labelKey]}
          description={t[item.descKey]}
          onClick={() => onBusiness("businessType", item.id)}
        />
      ))}
    </div>
  );
}

function StepCredentials({
  form,
  t,
  onChange
}: {
  form: InstallState;
  t: (typeof copy)[Language];
  onChange: <K extends keyof InstallState>(key: K, value: InstallState[K]) => void;
}) {
  return (
    <div className="grid gap-5">
      <Field label={t.restaurantName} htmlFor="restaurantName">
        <TextInput
          id="restaurantName"
          value={form.restaurantName}
          placeholder={t.restaurantName}
          onChange={(value) => onChange("restaurantName", value)}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.adminUser} htmlFor="username">
          <TextInput
            id="username"
            value={form.username}
            placeholder={t.adminUser}
            autoComplete="username"
            onChange={(value) => onChange("username", value)}
          />
        </Field>

        <Field label={t.password} hint={t.passwordHint} htmlFor="password">
          <TextInput
            id="password"
            type="password"
            value={form.password}
            placeholder={t.password}
            autoComplete="new-password"
            onChange={(value) => onChange("password", value)}
          />
        </Field>
      </div>
    </div>
  );
}

function StepProvider({
  form,
  t,
  providerConfigured,
  onSelect
}: {
  form: InstallState;
  t: (typeof copy)[Language];
  providerConfigured: boolean;
  onSelect: (value: DataProvider) => void;
}) {
  const label = providers.find((item) => item.id === form.provider)?.label ?? form.provider;
  return (
    <div>
      <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
        {providers.map((item) => {
          const configured = isProviderConfigured(item.id);
          return (
            <OptionCard
              key={item.id}
              active={form.provider === item.id}
              icon={<Database className="h-5 w-5" />}
              label={item.label}
              description={configured ? t.providerReady : t.providerMissing}
              badge={configured ? "ready" : "missing"}
              onClick={() => onSelect(item.id)}
            />
          );
        })}
      </div>

      <div
        className={clsx(
          "mt-5 flex items-center gap-3 rounded-2xl border px-4 py-3.5",
          providerConfigured ? "border-emerald-200 bg-emerald-50/70" : "border-amber-200 bg-amber-50/70"
        )}
      >
        {providerConfigured ? (
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
        ) : (
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
        )}
        <p className="text-sm text-ink">
          <span className="font-semibold">{label}</span>
          <span className="text-stone-600"> · {providerConfigured ? t.ready : t.missing}</span>
        </p>
      </div>
    </div>
  );
}

function slugify(value: string) {
  return (
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "sistema-restaurante"
  );
}

function InstalledView({
  form,
  sessionPassword,
  providerConfigured,
  t,
  stepLabels,
  onRestart
}: {
  form: InstallState;
  sessionPassword: string | null;
  providerConfigured: boolean;
  t: (typeof copy)[Language];
  stepLabels: string[];
  onRestart: () => void;
}) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const name = form.restaurantName.trim() || "Sistema Restaurante";
  const language = languages.find((item) => item.id === form.language);
  const providerLabel = providers.find((item) => item.id === form.provider)?.label ?? form.provider;
  const connection = providerConfigured ? t.ready : t.missing;

  function downloadAccess() {
    const installedAt = getInstalledAt();
    const date = new Date(installedAt ?? Date.now()).toLocaleString(form.language);
    const rows: [string, string][] = [
      [t.metricBusinessName, name],
      [t.metricBusinessType, t[form.businessType]],
      [t.metricLanguage, language?.label ?? form.language],
      [t.panelUrl, window.location.origin],
      [t.adminUser, form.username],
      [t.metricPassword, sessionPassword ?? t.passwordHidden],
      [t.provider, `${providerLabel} (${connection})`],
      [t.installedAt, date]
    ];
    const width = Math.max(...rows.map(([label]) => label.length)) + 2;
    const text = [
      t.fileTitle,
      "=".repeat(t.fileTitle.length),
      "",
      ...rows.map(([label, value]) => `${`${label}:`.padEnd(width)} ${value}`),
      "",
      t.fileKeep,
      ""
    ].join("\n");

    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `accesos-${slugify(name)}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setDownloaded(true);
  }

  return (
    <main
      lang={form.language}
      className="min-h-screen bg-cream text-ink lg:grid lg:grid-cols-[minmax(340px,420px)_1fr]"
    >
      <SidePanel title={t.installed} subtitle={t.successDesc} step={TOTAL_STEPS} labels={stepLabels} hints={[]} />

      <section className="flex min-h-screen flex-col">
        <div className="px-5 pt-6 sm:px-10 lg:hidden">
          <Brand />
        </div>

        <div className="flex flex-1 items-center px-5 py-10 sm:px-10 lg:px-16 lg:py-16">
          <div className="mx-auto w-full max-w-2xl motion-safe:animate-fade-up">
            <div className="relative h-16 w-16">
              <span aria-hidden className="absolute inset-0 rounded-full bg-emerald-400/40 motion-safe:animate-ring" />
              <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_10px_30px_-10px_rgba(16,185,129,0.7)] motion-safe:animate-pop">
                <Check className="h-8 w-8" strokeWidth={3} />
              </span>
            </div>

            <p className="mt-7 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">{t.installed}</p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight sm:text-[2.5rem] sm:leading-[1.1]">
              {t.successTitle.replace("{name}", name)}
            </h2>
            <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-stone-600">{t.successDesc}</p>

            {/* Summary */}
            <div className="mt-8 overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-card">
              <p className="border-b border-stone-100 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500">
                {t.summaryHeading}
              </p>
              <dl className="grid gap-px bg-stone-100 sm:grid-cols-2">
                <SummaryItem icon={<Store className="h-4 w-4" />} label={t.metricBusinessName} value={name} />
                <SummaryItem
                  icon={businessIcons[form.businessType]}
                  label={t.metricBusinessType}
                  value={t[form.businessType]}
                />
                <SummaryItem
                  icon={<Languages className="h-4 w-4" />}
                  label={t.metricLanguage}
                  value={
                    <span className="inline-flex items-center gap-2">
                      <span aria-hidden>{language?.flag}</span>
                      {language?.label}
                    </span>
                  }
                />
                <SummaryItem icon={<UserRound className="h-4 w-4" />} label={t.metricUser} value={form.username || "admin"} />
                <SummaryItem
                  icon={<KeyRound className="h-4 w-4" />}
                  label={t.metricPassword}
                  value={
                    sessionPassword ? (
                      <span className="inline-flex items-center gap-2">
                        <span className="font-mono text-[13px]">
                          {showPassword ? sessionPassword : "•".repeat(Math.min(sessionPassword.length, 12))}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowPassword((current) => !current)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="rounded-md p-1 text-stone-400 transition hover:bg-stone-100 hover:text-ink"
                        >
                          {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </span>
                    ) : (
                      <span className="font-normal text-stone-500">{t.passwordHidden}</span>
                    )
                  }
                />
                <SummaryItem
                  icon={<Database className="h-4 w-4" />}
                  label={t.metricProvider}
                  value={
                    <span className="inline-flex items-center gap-2">
                      {providerLabel}
                      <span
                        className={clsx(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                          providerConfigured ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                        )}
                      >
                        <span
                          className={clsx("h-1.5 w-1.5 rounded-full", providerConfigured ? "bg-emerald-500" : "bg-amber-500")}
                        />
                        {connection}
                      </span>
                    </span>
                  }
                />
              </dl>
            </div>

            {!providerConfigured ? (
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3.5">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <p className="text-sm leading-relaxed text-ink">
                  {t.envNextStep.replace("{provider}", providerLabel)}
                </p>
              </div>
            ) : null}

            {/* Access download */}
            <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-saffron/40 bg-saffron/[0.07] p-5 sm:flex-row sm:items-center">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink text-saffron">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold">{t.accessTitle}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-stone-600">
                  {sessionPassword ? t.accessWarning : t.accessWarningNoPass}
                </p>
              </div>
              <button
                type="button"
                onClick={downloadAccess}
                className={clsx(
                  "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition active:scale-[0.98]",
                  downloaded
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-ink bg-white text-ink hover:bg-ink hover:text-white"
                )}
              >
                {downloaded ? <Check className="h-4 w-4" strokeWidth={3} /> : <Download className="h-4 w-4" />}
                {downloaded ? t.downloaded : t.downloadAccess}
              </button>
            </div>
          </div>
        </div>

        <footer className="sticky bottom-0 border-t border-stone-200/70 bg-cream/85 px-5 backdrop-blur-md sm:px-10 lg:px-16">
          <div className="mx-auto flex w-full max-w-2xl items-center justify-between py-4">
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-stone-600 transition hover:bg-stone-200/60 hover:text-ink"
            >
              <RotateCcw className="h-4 w-4" />
              {t.restart}
            </button>
            <button
              type="button"
              onClick={() => router.push("/panel")}
              className="group inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-6 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(21,18,15,0.6)] transition hover:bg-black active:scale-[0.98]"
            >
              {t.openPanel}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </footer>
      </section>
    </main>
  );
}

function SummaryItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 bg-white px-5 py-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-stone-600 [&_svg]:h-4 [&_svg]:w-4">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-stone-500">{label}</dt>
        <dd className="mt-0.5 truncate text-sm font-semibold">{value}</dd>
      </div>
    </div>
  );
}
