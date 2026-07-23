"use client";

import { useEffect, useState } from "react";

interface PendingFieldLog {
  id: string;
  payload: Record<string, string | number | undefined>;
}

const DATABASE_NAME = "agrovest-field";
const STORE_NAME = "pending-field-logs";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function queueRecord(record: PendingFieldLog): Promise<void> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(record);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  database.close();
}

async function pendingRecords(): Promise<PendingFieldLog[]> {
  const database = await openDatabase();
  const records = await new Promise<PendingFieldLog[]>((resolve, reject) => {
    const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result as PendingFieldLog[]);
    request.onerror = () => reject(request.error);
  });
  database.close();
  return records;
}

async function removeRecord(id: string): Promise<void> {
  const database = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  database.close();
}

export function FieldLogForm({ campaignId, plotId }: { campaignId: string; plotId: string }) {
  const [online, setOnline] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [queued, setQueued] = useState(0);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function refreshQueue() {
    setQueued((await pendingRecords()).length);
  }

  async function syncQueue() {
    if (!navigator.onLine) return;
    const records = await pendingRecords();
    for (const record of records) {
      const response = await fetch("/api/commands/submit-field-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record.payload),
      });
      if (response.ok) await removeRecord(record.id);
    }
    await refreshQueue();
  }

  useEffect(() => {
    setOnline(navigator.onLine);
    void refreshQueue();
    void navigator.serviceWorker?.register("/sw.js");
    const onOnline = () => {
      setOnline(true);
      void syncQueue();
    };
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    setHydrated(true);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    const idempotencyKey = crypto.randomUUID();
    const payload = {
      campaignId,
      plotId,
      activity: String(form.get("activity") ?? ""),
      condition: String(form.get("condition") ?? ""),
      challenge: String(form.get("challenge") ?? ""),
      correctiveAction: String(form.get("correctiveAction") ?? ""),
      nextAction: String(form.get("nextAction") ?? ""),
      completionPercent: Number(form.get("completionPercent") ?? 0),
      latitude: form.get("latitude") ? Number(form.get("latitude")) : undefined,
      longitude: form.get("longitude") ? Number(form.get("longitude")) : undefined,
      offlineCreatedAt: new Date().toISOString(),
      idempotencyKey,
    };
    try {
      if (!navigator.onLine) {
        await queueRecord({ id: idempotencyKey, payload });
        await refreshQueue();
        setMessage("Saved securely on this device. It will sync when connectivity returns.");
        event.currentTarget.reset();
        return;
      }
      const response = await fetch("/api/commands/submit-field-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as {
        data?: { reference: string };
        error?: { message: string };
      };
      if (!response.ok) {
        setMessage(result.error?.message ?? "Field log submission failed.");
        return;
      }
      setMessage(`Field log ${result.data?.reference ?? ""} submitted for supervisor review.`);
      event.currentTarget.reset();
    } catch {
      await queueRecord({ id: idempotencyKey, payload });
      await refreshQueue();
      setMessage("Connection was interrupted. The log is queued safely on this device.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="card portal-card">
      <div
        className="sync-status"
        role="status"
        data-field-log-hydrated={hydrated ? "true" : "false"}
      >
        <span className={`sync-dot ${online ? "" : "sync-dot--offline"}`} aria-hidden="true" />
        {online ? "Online" : "Offline"} · {queued} record{queued === 1 ? "" : "s"} awaiting sync
        {online && queued > 0 ? (
          <button className="button button--ghost" type="button" onClick={() => void syncQueue()}>
            Sync now
          </button>
        ) : null}
      </div>
      <h2 style={{ marginTop: "1rem" }}>Daily field log</h2>
      <p style={{ color: "var(--slate-500)", fontSize: ".78rem" }}>
        Original offline time and server synchronisation time are kept separately. Media is queued
        without embedding account secrets.
      </p>
      <form className="form-grid" onSubmit={submit}>
        <div className="field">
          <label htmlFor="field-activity">Activity</label>
          <input
            id="field-activity"
            name="activity"
            required
            placeholder="e.g. fertiliser application"
          />
        </div>
        <div className="field">
          <label htmlFor="field-condition">Crop or livestock condition</label>
          <textarea id="field-condition" name="condition" required />
        </div>
        <div className="form-grid form-grid--two">
          <div className="field">
            <label htmlFor="field-challenge">Challenge</label>
            <textarea id="field-challenge" name="challenge" />
          </div>
          <div className="field">
            <label htmlFor="field-corrective">Corrective action</label>
            <textarea id="field-corrective" name="correctiveAction" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="field-next">Next action</label>
          <input id="field-next" name="nextAction" required />
        </div>
        <div className="form-grid form-grid--two">
          <div className="field">
            <label htmlFor="field-completion">Completion percentage</label>
            <input
              id="field-completion"
              name="completionPercent"
              type="number"
              min="0"
              max="100"
              required
            />
          </div>
          <div className="field">
            <span className="field__label">Optional geotag</span>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: ".5rem" }}>
              <input
                aria-label="Latitude"
                name="latitude"
                type="number"
                step="any"
                min="-90"
                max="90"
              />
              <input
                aria-label="Longitude"
                name="longitude"
                type="number"
                step="any"
                min="-180"
                max="180"
              />
            </div>
          </div>
        </div>
        {message ? (
          <div className="form-message form-message--success" role="status">
            {message}
          </div>
        ) : null}
        <button className="button button--primary" disabled={pending}>
          {pending ? "Saving…" : online ? "Submit field log" : "Save offline"}
        </button>
      </form>
    </div>
  );
}
