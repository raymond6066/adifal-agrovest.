export interface StockLotState {
  id: string;
  itemId: string;
  warehouseId: string;
  quantityMilliUnits: bigint;
  reservedMilliUnits: bigint;
  version: number;
}

export type InventoryMovementType =
  | "PURCHASE_RECEIPT"
  | "TRANSFER"
  | "ISSUE_TO_CAMPAIGN"
  | "RETURN"
  | "ADJUSTMENT"
  | "CONSUMPTION"
  | "HARVEST_RECEIPT"
  | "SALE_DISPATCH"
  | "DAMAGE"
  | "EXPIRY"
  | "WRITE_OFF"
  | "REVERSAL";

export interface InventoryMovement {
  id: string;
  reference: string;
  lotId: string;
  type: InventoryMovementType;
  quantityMilliUnits: bigint;
  actorId: string;
  campaignId?: string;
  reversalOfId?: string;
  createdAt: Date;
}

const positiveMovements = new Set<InventoryMovementType>([
  "PURCHASE_RECEIPT",
  "RETURN",
  "ADJUSTMENT",
  "HARVEST_RECEIPT",
  "REVERSAL",
]);

export function postInventoryMovement(
  lot: StockLotState,
  movement: InventoryMovement,
  expectedVersion: number,
): StockLotState {
  if (lot.version !== expectedVersion) throw new Error("Inventory version conflict.");
  if (movement.quantityMilliUnits <= 0n) {
    throw new RangeError("Inventory movement quantity must be positive.");
  }
  const signedQuantity = positiveMovements.has(movement.type)
    ? movement.quantityMilliUnits
    : -movement.quantityMilliUnits;
  const resultingQuantity = lot.quantityMilliUnits + signedQuantity;
  if (resultingQuantity < 0n) {
    throw new Error("Inventory movement would create negative stock.");
  }
  if (resultingQuantity < lot.reservedMilliUnits) {
    throw new Error("Inventory movement would reduce stock below reserved quantity.");
  }
  return { ...lot, quantityMilliUnits: resultingQuantity, version: lot.version + 1 };
}
