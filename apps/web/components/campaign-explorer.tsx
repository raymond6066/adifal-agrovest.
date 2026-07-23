"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatMoney } from "@agrovest/finance";
import { ProgressBar, StatusBadge } from "@agrovest/ui";

interface CampaignView {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  hectares: string | null;
  capacityLabel: string | null;
  targetMinor: string;
  minimumContributionMinor: string;
  amountSettledMinor: string;
  investorCount: number;
  status: string;
  riskLevel: string;
  state: string;
  geopoliticalZone: string;
  safeLocation: string;
  fundingClosesAt: string;
  expectedHarvestAt: string;
  returnPolicy: string;
}

export function CampaignExplorer({ campaigns }: { campaigns: CampaignView[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [state, setState] = useState("ALL");
  const [sort, setSort] = useState("CLOSING");
  const categories = [...new Set(campaigns.map((campaign) => campaign.category))].sort();
  const states = [...new Set(campaigns.map((campaign) => campaign.state))].sort();

  const results = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const filtered = campaigns.filter(
      (campaign) =>
        (category === "ALL" || campaign.category === category) &&
        (state === "ALL" || campaign.state === state) &&
        (!needle ||
          [campaign.title, campaign.category, campaign.safeLocation, campaign.summary].some(
            (value) => value.toLowerCase().includes(needle),
          )),
    );
    return [...filtered].sort((left, right) => {
      if (sort === "ALPHABETICAL") return left.title.localeCompare(right.title);
      if (sort === "FUNDED") {
        const leftPercent = Number(
          (BigInt(left.amountSettledMinor) * 10_000n) / BigInt(left.targetMinor),
        );
        const rightPercent = Number(
          (BigInt(right.amountSettledMinor) * 10_000n) / BigInt(right.targetMinor),
        );
        return rightPercent - leftPercent;
      }
      if (sort === "RECENT") return right.id.localeCompare(left.id);
      return new Date(left.fundingClosesAt).getTime() - new Date(right.fundingClosesAt).getTime();
    });
  }, [campaigns, category, search, sort, state]);

  return (
    <>
      <div className="filters" role="search" aria-label="Campaign filters">
        <div className="field">
          <label htmlFor="campaign-search">Search</label>
          <input
            id="campaign-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Crop, campaign or location"
          />
        </div>
        <div className="field">
          <label htmlFor="campaign-category">Category</label>
          <select
            id="campaign-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="ALL">All categories</option>
            {categories.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="campaign-state">State</label>
          <select
            id="campaign-state"
            value={state}
            onChange={(event) => setState(event.target.value)}
          >
            <option value="ALL">All states</option>
            {states.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="campaign-sort">Sort</label>
          <select id="campaign-sort" value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="CLOSING">Closing soon</option>
            <option value="RECENT">Recently added</option>
            <option value="FUNDED">Percentage funded</option>
            <option value="ALPHABETICAL">Alphabetical</option>
          </select>
        </div>
      </div>
      <p aria-live="polite" style={{ color: "var(--slate-500)", fontSize: ".82rem" }}>
        {results.length} campaign{results.length === 1 ? "" : "s"} found
      </p>
      <div className="card-grid">
        {results.map((campaign) => {
          const target = BigInt(campaign.targetMinor);
          const settled = BigInt(campaign.amountSettledMinor);
          const percentage = target === 0n ? 0 : Number((settled * 10_000n) / target) / 100;
          return (
            <article key={campaign.id} className="card campaign-card">
              <div className="campaign-card__visual">
                <StatusBadge status={campaign.status} />
                <strong>{campaign.category}</strong>
              </div>
              <div className="campaign-card__body">
                <div className="campaign-card__meta">
                  <span>{campaign.safeLocation}</span>
                  <span>{campaign.riskLevel.toLowerCase()} risk</span>
                </div>
                <h3>{campaign.title}</h3>
                <p style={{ color: "var(--slate-700)", fontSize: ".84rem" }}>{campaign.summary}</p>
                <ProgressBar value={percentage} label={`${campaign.title} funding`} />
                <div className="campaign-card__funding">
                  <div>
                    <strong>{formatMoney(settled)}</strong>
                    <span>verified of {formatMoney(target)}</span>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <strong>{percentage.toFixed(1)}%</strong>
                    <span>{campaign.investorCount} investors</span>
                  </div>
                </div>
                <div className="campaign-card__footer">
                  <span style={{ fontSize: ".72rem", color: "var(--slate-500)" }}>
                    {campaign.returnPolicy.replaceAll("_", " ")}
                  </span>
                  <Link href={`/campaigns/${campaign.slug}`}>Review campaign →</Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
