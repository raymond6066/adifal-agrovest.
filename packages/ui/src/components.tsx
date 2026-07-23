import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Button({
  variant = "primary",
  className = "",
  ...properties
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
}) {
  return <button className={`button button--${variant} ${className}`.trim()} {...properties} />;
}

export function Card({
  children,
  className = "",
  as: Component = "section",
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "article" | "div";
}) {
  return <Component className={`card ${className}`.trim()}>{children}</Component>;
}

export function Stat({
  label,
  value,
  detail,
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <div className="stat">
      <span className="stat__label">{label}</span>
      <strong className="stat__value">{value}</strong>
      {detail ? <span className="stat__detail">{detail}</span> : null}
    </div>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="progress" aria-label={label}>
      <div className="progress__track" aria-hidden="true">
        <span className="progress__fill" style={{ width: `${clamped}%` }} />
      </div>
      <span className="sr-only">
        {label}: {clamped.toFixed(1)}%
      </span>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const category = /FAILED|REJECTED|CANCELLED|SUSPENDED|CRITICAL/.test(status)
    ? "danger"
    : /DELAYED|PENDING|REVIEW|PAUSED|EXPIRED/.test(status)
      ? "warning"
      : /OPEN|ACTIVE|VERIFIED|FUNDED|COMPLETED|SETTLED|PUBLISHED/.test(status)
        ? "success"
        : "neutral";
  return <span className={`status status--${category}`}>{status.replaceAll("_", " ")}</span>;
}

export function Alert({
  title,
  children,
  tone = "info",
}: {
  title: string;
  children: ReactNode;
  tone?: "info" | "warning" | "danger" | "success";
}) {
  return (
    <div className={`alert alert--${tone}`} role={tone === "danger" ? "alert" : "status"}>
      <strong>{title}</strong>
      <div>{children}</div>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-state__mark" aria-hidden="true">
        AG
      </div>
      <h3>{title}</h3>
      <div>{children}</div>
    </div>
  );
}

export function DataTable({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: Array<{ key: string; label: string; align?: "left" | "right" }>;
  rows: Array<Record<string, ReactNode>>;
}) {
  return (
    <div className="table-scroll" tabIndex={0} aria-label={`${caption} scrollable table`}>
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={column.align === "right" ? "align-right" : ""}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={String(row.id ?? index)}>
              {columns.map((column) => (
                <td key={column.key} className={column.align === "right" ? "align-right" : ""}>
                  {row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
