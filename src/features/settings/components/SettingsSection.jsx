import { Card } from "../../../components/ui/Card.jsx";

export function SettingsSection({ children, description, title }) {
  return (
    <Card>
      <div className="max-w-2xl">
        <h2 className="text-section-title">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-muted">{description}</p>
      </div>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">{children}</div>
    </Card>
  );
}
