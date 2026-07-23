# Farm operations

Campaign production is represented by farm, plot/capacity unit, cycle, plan, task, input, inventory, procurement, inspection, incident, harvest, storage, sale and evidence records.

## Field evidence

The field PWA stores unsent logs in IndexedDB without session secrets. Each record contains a random idempotency key and the original offline timestamp. On reconnection the same payload is submitted; the server keeps a separate synchronisation timestamp and returns the existing record on retry.

Required daily-log information includes activity, crop/livestock condition, next action and completion percentage. Challenge, corrective action and geotag are optional. File uploads pass content-type/size checks and a malware scanner before private storage.

## Verification

The submitter cannot verify their own field log. A supervisor reviews source evidence and creates an investor-update draft. Operations/content publishes only supervisor-verified updates. Published updates notify investors with settled contributions to that campaign.

## Incident and harvest controls

Incidents have severity, category, action, status and evidence; high/critical issues can move a campaign to delayed, loss or claim review. Harvest creates a traceable batch with quantity, unit, grade and receiving warehouse. Inventory cannot become negative or fall below reserved quantities. Sale reconciliation requires buyer, dispatch/quantity, invoice and cash evidence before campaign return calculation.
