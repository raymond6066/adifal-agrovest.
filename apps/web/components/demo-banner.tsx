export function DemoBanner() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "false") return null;
  return (
    <div className="demo-banner" role="status">
      Demonstration environment — fictional farms and investors, mock payments, no live public-money
      acceptance.
    </div>
  );
}
