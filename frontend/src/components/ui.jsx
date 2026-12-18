// Small shared UI kit for the Counseling Hub design system.
// Colors/radii come from tailwind.config.js (sage, mint, cream, lavender, ink).

const cx = (...parts) => parts.filter(Boolean).join(" ");

export const Card = ({ className, children, ...rest }) => (
  <div
    className={cx("bg-white border border-line rounded-card shadow-card", className)}
    {...rest}
  >
    {children}
  </div>
);

export const CardHeader = ({ title, subtitle, action }) => (
  <div className="flex items-start justify-between gap-3 px-5 pt-5">
    <div className="min-w-0">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {subtitle && <p className="text-sm text-ink-muted mt-0.5">{subtitle}</p>}
    </div>
    {action}
  </div>
);

export const CardBody = ({ className, children }) => (
  <div className={cx("p-5", className)}>{children}</div>
);

const buttonVariants = {
  primary: "bg-sage text-white hover:bg-sage-700 disabled:bg-sage/50",
  secondary: "bg-mint text-sage-800 hover:bg-sage-200 disabled:opacity-50",
  outline: "border border-line bg-white text-ink hover:bg-cream disabled:opacity-50",
  ghost: "text-ink-soft hover:bg-sage-100 disabled:opacity-50",
  danger: "bg-white border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50",
};

const buttonSizes = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2.5 text-sm",
};

export const Button = ({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  children,
  ...rest
}) => (
  <button
    type={type}
    className={cx(
      "inline-flex items-center justify-center gap-2 rounded-ctl font-medium transition-colors disabled:cursor-not-allowed",
      buttonVariants[variant],
      buttonSizes[size],
      className
    )}
    {...rest}
  >
    {children}
  </button>
);

const badgeTones = {
  neutral: "bg-cream text-ink-soft border border-line",
  success: "bg-sage-100 text-sage-700",
  warning: "bg-amber-50 text-amber-700",
  info: "bg-lavender-soft text-lavender-deep",
  danger: "bg-red-50 text-red-600",
};

export const Badge = ({ tone = "neutral", className, children }) => (
  <span
    className={cx(
      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
      badgeTones[tone],
      className
    )}
  >
    {children}
  </span>
);

export const Avatar = ({ name = "", size = 36, tone = "sage" }) => {
  const tones = {
    sage: "bg-sage-100 text-sage-700",
    lavender: "bg-lavender text-lavender-deep",
  };
  return (
    <div
      className={cx(
        "rounded-full flex items-center justify-center font-semibold shrink-0",
        tones[tone]
      )}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {name.charAt(0).toUpperCase() || "?"}
    </div>
  );
};

export const PageHeader = ({ title, subtitle, action }) => (
  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
    <div>
      <h1 className="text-2xl font-bold text-ink">{title}</h1>
      {subtitle && <p className="text-sm text-ink-muted mt-1">{subtitle}</p>}
    </div>
    {action}
  </div>
);

export const StatCard = ({ label, value, hint, icon: Icon, tone = "sage" }) => {
  const tones = {
    sage: "bg-sage-100 text-sage-700",
    lavender: "bg-lavender text-lavender-deep",
  };
  return (
    <Card className="p-5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm text-ink-muted">{label}</p>
        <p className="text-2xl font-bold text-ink mt-1">{value}</p>
        {hint && <p className="text-xs text-ink-muted mt-1">{hint}</p>}
      </div>
      {Icon && (
        <span className={cx("p-2.5 rounded-ctl shrink-0", tones[tone])}>
          <Icon size={20} />
        </span>
      )}
    </Card>
  );
};

export const EmptyState = ({ icon: Icon, title, text }) => (
  <div className="flex flex-col items-center text-center py-8 px-4">
    {Icon && (
      <span className="p-3 rounded-full bg-mint text-sage mb-3">
        <Icon size={22} />
      </span>
    )}
    <p className="text-sm font-medium text-ink">{title}</p>
    {text && <p className="text-sm text-ink-muted mt-1 max-w-xs">{text}</p>}
  </div>
);

export const Alert = ({ tone = "danger", children }) => {
  const tones = {
    danger: "bg-red-50 text-red-700 border-red-100",
    success: "bg-sage-100 text-sage-800 border-sage-200",
  };
  return (
    <div className={cx("text-sm rounded-ctl border px-4 py-2.5", tones[tone])} role="alert">
      {children}
    </div>
  );
};

export const Skeleton = ({ className }) => (
  <div className={cx("animate-pulse rounded-ctl bg-sage-100", className)} />
);

// Placeholder shown inside the app shell while a page's data loads, so the
// sidebar and header stay in place (no full-screen spinner).
export const PageSkeleton = () => (
  <div className="space-y-6" aria-busy="true" aria-label="Loading">
    <div className="space-y-2">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="h-4 w-80 max-w-full" />
    </div>
    <div className="grid sm:grid-cols-3 gap-4">
      <Skeleton className="h-24" />
      <Skeleton className="h-24" />
      <Skeleton className="h-24" />
    </div>
    <Skeleton className="h-64" />
  </div>
);

export const inputClass =
  "w-full rounded-ctl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-sage focus:outline-none focus:ring-2 focus:ring-sage/20";
