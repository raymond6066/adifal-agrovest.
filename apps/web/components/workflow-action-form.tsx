"use client";

import { useState } from "react";

export interface WorkflowField {
  name: string;
  label: string;
  type?: "text" | "number" | "date" | "datetime-local" | "textarea" | "select";
  options?: Array<{ value: string; label: string }>;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
}

export function WorkflowActionForm({
  title,
  description,
  command,
  fields,
  hidden,
  submitLabel,
}: {
  title: string;
  description: string;
  command: string;
  fields: WorkflowField[];
  hidden?: Record<string, string | number | boolean | null>;
  submitLabel: string;
}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    const data = new FormData(event.currentTarget);
    const body: Record<string, string | number | boolean | null> = { ...hidden };
    for (const field of fields) {
      const value = data.get(field.name);
      body[field.name] = typeof value === "string" ? value : "";
    }
    try {
      const response = await fetch(`/api/commands/${command}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json()) as {
        data?: { reference?: string; status?: string };
        error?: { message: string };
      };
      if (!response.ok) {
        setMessage({ tone: "error", text: payload.error?.message ?? "Action failed." });
        return;
      }
      const reference = payload.data?.reference ? ` Reference ${payload.data.reference}.` : "";
      setMessage({ tone: "success", text: `Action completed.${reference}` });
      window.setTimeout(() => window.location.reload(), 650);
    } catch {
      setMessage({ tone: "error", text: "The workflow service is temporarily unavailable." });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="card portal-card">
      <h3>{title}</h3>
      <p style={{ color: "var(--slate-500)", fontSize: ".78rem" }}>{description}</p>
      <form className="form-grid" onSubmit={submit}>
        {fields.map((field) => (
          <div className="field" key={field.name}>
            <label htmlFor={`${command}-${field.name}`}>{field.label}</label>
            {field.type === "textarea" ? (
              <textarea
                id={`${command}-${field.name}`}
                name={field.name}
                defaultValue={field.defaultValue}
                placeholder={field.placeholder}
                required={field.required}
              />
            ) : field.type === "select" ? (
              <select
                id={`${command}-${field.name}`}
                name={field.name}
                defaultValue={field.defaultValue}
                required={field.required}
              >
                {field.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`${command}-${field.name}`}
                name={field.name}
                type={field.type ?? "text"}
                defaultValue={field.defaultValue}
                placeholder={field.placeholder}
                required={field.required}
              />
            )}
          </div>
        ))}
        {message ? (
          <div className={`form-message form-message--${message.tone}`} role="status">
            {message.text}
          </div>
        ) : null}
        <button className="button button--primary" disabled={pending}>
          {pending ? "Submitting…" : submitLabel}
        </button>
      </form>
    </div>
  );
}
