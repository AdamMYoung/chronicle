/**
 * Simple, transparent analysis that runs entirely on the device.
 *
 * Deliberately plain: counts, averages and "how often did X follow Y". No
 * scoring, no diagnosis – the aim is to give the user and their clinician a
 * clear picture, not to tell them what's wrong. One file per subject, no React.
 */
export * from "./bowel";
export * from "./daily";
export * from "./headache";
export * from "./impact";
export * from "./locations";
export * from "./medication";
export * from "./painkillers";
export * from "./patterns";
export * from "./period";
export * from "./ratings";
export * from "./stats";
export * from "./symptoms";
export * from "./compare";
export * from "./daily-life";
