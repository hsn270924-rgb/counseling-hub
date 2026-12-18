import Logo from "./Logo.jsx";
import { Card } from "./ui.jsx";

// Shared calm layout for the login / register / password screens.
const AuthLayout = ({ title, subtitle, footer, children }) => (
  <div className="min-h-screen flex items-center justify-center bg-cream px-4 py-10">
    <div className="w-full max-w-md">
      <div className="flex justify-center mb-8">
        <Logo size={100} />
      </div>

      <Card className="p-8">
        <h1 className="text-2xl font-bold text-ink">{title}</h1>
        {subtitle && <p className="text-sm text-ink-muted mt-1.5">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </Card>

      {footer && <div className="mt-6 text-center text-sm text-ink-muted">{footer}</div>}
    </div>
  </div>
);

export default AuthLayout;
