/** Checks for data from outside (backups, Drive), shared by entries and records. */
export const isObject = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
/** A moment in milliseconds. */
export const isTime = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x >= 0;
export const hasProto = (x: unknown): boolean => typeof x === "object" && x !== null && (Object.hasOwn(x, "__proto__") || Object.values(x).some(hasProto));
