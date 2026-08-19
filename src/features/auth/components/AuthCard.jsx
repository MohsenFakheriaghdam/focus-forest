import { Link } from "react-router-dom";
import { Badge } from "../../../components/ui/Badge.jsx";
import { Card } from "../../../components/ui/Card.jsx";

export function AuthCard({ children, description, footer, title }) {
  return (
    <main className="grid min-h-[calc(100svh-4.5rem)] place-items-center px-4 py-10 sm:px-6 sm:py-14">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <Badge>Secure account access</Badge>
        <h1 className="mt-5 text-page-title">{title}</h1>
        <p className="mt-3 text-body text-muted">{description}</p>
        <div className="mt-7">{children}</div>
        <p className="mt-6 border-t border-border pt-5 text-sm text-muted">
          {footer}
        </p>
        <Link className="mt-4 inline-flex text-sm font-semibold text-primary-strong hover:underline" to="/">
          Return home
        </Link>
      </Card>
    </main>
  );
}
