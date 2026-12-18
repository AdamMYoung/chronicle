/**
 * Region definitions for the body map (pain) and head map (headaches).
 *
 * Each view is an SVG made of separate shapes, one per tappable region.
 * Ids end in -l / -r for the person's own left and right. In a front view the
 * person's right side is on the viewer's left, so shapes are mirrored.
 * Ids are stored in entries – never rename one once released.
 */

export type Shape =
  | { kind: "rect"; x: number; y: number; w: number; h: number; r: number }
  | { kind: "ellipse"; cx: number; cy: number; rx: number; ry: number }
  /** SVG path data drawn in a 200-wide view; `mirrored` flips it left to right. */
  | { kind: "path"; d: string; mirrored?: boolean };

export interface Region {
  id: string;
  shape: Shape;
}

export interface MapView {
  name: string;
  width: number;
  height: number;
  /** Non-interactive outline drawn behind the regions. */
  outline?: Shape;
  /** Non-interactive decoration (SVG path data) drawn on top, e.g. facial features. */
  decoration?: string;
  /** Extra non-interactive shapes drawn with the outline, e.g. ears. */
  outlineExtras?: Shape[];
  /** Which side of the picture is the person's left. */
  leftSide: "viewer-left" | "viewer-right";
  regions: Region[];
}

export interface MapDef {
  views: MapView[];
  labels: Record<string, string>;
  /** Extra options shown as buttons under the picture. */
  extras: { value: string; label: string }[];
}

const W = 200;
const rect = (x: number, y: number, w: number, h: number, r = 10): Shape => ({ kind: "rect", x, y, w, h, r });
const ell = (cx: number, cy: number, rx: number, ry: number): Shape => ({ kind: "ellipse", cx, cy, rx, ry });
const path = (d: string): Shape => ({ kind: "path", d });
const mirror = (s: Shape): Shape =>
  s.kind === "rect" ? { ...s, x: W - s.x - s.w } : s.kind === "ellipse" ? { ...s, cx: W - s.cx } : { ...s, mirrored: !s.mirrored };

/**
 * Add a left/right pair. `shape` is drawn on the viewer's left; its mirror on
 * the viewer's right. `leftSide` says which of those is the person's left.
 */
function pair(base: string, shape: Shape, leftSide: MapView["leftSide"]): Region[] {
  const viewerLeft = leftSide === "viewer-left" ? `${base}-l` : `${base}-r`;
  const viewerRight = leftSide === "viewer-left" ? `${base}-r` : `${base}-l`;
  return [
    { id: viewerLeft, shape },
    { id: viewerRight, shape: mirror(shape) },
  ];
}

/* ---------------- Body ---------------- */

function limbs(side: MapView["leftSide"], back: boolean): Region[] {
  return [
    ...pair("shoulder", rect(40, 92, 30, 28, 14), side),
    ...pair("upper-arm", rect(40, 123, 22, 62, 11), side),
    ...pair("forearm", rect(36, 188, 20, 58, 10), side),
    ...pair("hand", ell(45, 262, 11, 14), side),
    ...pair(back ? "back-thigh" : "thigh", rect(74, 250, 24, 74, 12), side),
    ...pair("knee", ell(86, 335, 12, 9), side),
    ...pair(back ? "calf" : "shin", rect(76, 347, 20, 62, 10), side),
    ...pair("foot", ell(84, 421, 14, 8), side),
  ];
}

export const BODY_MAP: MapDef = {
  views: [
    {
      name: "Front",
      width: W,
      height: 440,
      leftSide: "viewer-right",
      regions: [
        { id: "head", shape: ell(100, 40, 25, 31) },
        { id: "neck", shape: rect(88, 72, 24, 17, 6) },
        { id: "chest", shape: rect(72, 92, 56, 50) },
        { id: "tummy-upper", shape: rect(72, 145, 56, 33, 8) },
        { id: "tummy-lower", shape: rect(72, 181, 56, 30, 8) },
        { id: "pelvis", shape: rect(76, 214, 48, 32, 12) },
        ...pair("hip", rect(58, 206, 15, 38, 7), "viewer-right"),
        ...limbs("viewer-right", false),
      ],
    },
    {
      name: "Back",
      width: W,
      height: 440,
      leftSide: "viewer-left",
      regions: [
        { id: "head-back", shape: ell(100, 40, 25, 31) },
        { id: "neck-back", shape: rect(88, 72, 24, 17, 6) },
        { id: "upper-back", shape: rect(72, 92, 56, 58) },
        { id: "lower-back", shape: rect(72, 153, 56, 58, 8) },
        ...pair("buttock", rect(74, 214, 25, 33, 12), "viewer-left"),
        ...limbs("viewer-left", true),
      ],
    },
  ],
  labels: {
    head: "Head",
    neck: "Neck",
    chest: "Chest",
    "tummy-upper": "Upper tummy",
    "tummy-lower": "Lower tummy",
    pelvis: "Pelvis / groin",
    "head-back": "Back of head",
    "neck-back": "Back of neck",
    "upper-back": "Upper back",
    "lower-back": "Lower back",
    ...sided({
      shoulder: "shoulder",
      "upper-arm": "upper arm",
      forearm: "forearm / elbow",
      hand: "hand / wrist",
      hip: "hip",
      thigh: "thigh",
      "back-thigh": "back of thigh",
      knee: "knee",
      shin: "shin",
      calf: "calf",
      foot: "foot / ankle",
      buttock: "buttock",
    }),
    "all-over": "All over",
    joints: "Lots of joints",
  },
  extras: [
    { value: "all-over", label: "All over" },
    { value: "joints", label: "Lots of joints" },
  ],
};

/* ---------------- Head ---------------- */

// A soft, rounded head shape.
const HEAD_OUTLINE = path("M100 10 C148 10 171 46 171 94 C171 142 146 186 100 192 C54 186 29 142 29 94 C29 46 52 10 100 10 Z");
const EARS = [ell(25, 100, 9, 20), ell(175, 100, 9, 20)];
// Crown: a band following the top of the head.
const CROWN = path("M46 50 C56 22 144 22 154 50 C136 41 64 41 46 50 Z");

export const HEAD_MAP: MapDef = {
  views: [
    {
      name: "Face",
      width: W,
      height: 240,
      outline: HEAD_OUTLINE,
      outlineExtras: [...EARS, rect(80, 180, 40, 54, 14)],
      // Friendly face: relaxed closed eyes, small nose and a gentle smile.
      decoration: "M70 97 Q80 104 90 97 M110 97 Q120 104 130 97 M98 114 Q101 121 96 123 M88 150 Q100 159 112 150",
      leftSide: "viewer-right",
      regions: [
        { id: "top", shape: CROWN },
        { id: "forehead", shape: path("M54 58 C72 49 128 49 146 58 L142 76 C122 69 78 69 58 76 Z") },
        ...pair("temple", path("M33 70 C37 60 45 56 52 60 L57 90 C50 95 41 97 33 96 C31 88 31 78 33 70 Z"), "viewer-right"),
        ...pair("eye", path("M64 95 C71 86 89 86 95 95 C89 103 71 103 64 95 Z"), "viewer-right"),
        ...pair("sinus", path("M62 110 C70 105 85 106 92 112 C93 124 87 134 77 137 C67 135 61 125 62 110 Z"), "viewer-right"),
        ...pair("jaw", path("M42 136 C50 140 57 147 63 155 C71 165 81 172 93 177 L90 188 C75 184 62 174 53 163 C47 155 43 146 42 136 Z"), "viewer-right"),
      ],
    },
    {
      name: "Back",
      width: W,
      height: 240,
      outline: HEAD_OUTLINE,
      outlineExtras: EARS,
      leftSide: "viewer-left",
      regions: [
        { id: "top", shape: CROWN },
        ...pair("back-head", path("M34 70 C40 54 62 48 97 48 L97 126 C76 126 53 124 36 116 C31 101 31 85 34 70 Z"), "viewer-left"),
        ...pair("skull-base", path("M39 125 C56 132 78 134 97 134 L97 172 C83 172 70 168 60 160 C50 151 43 139 39 125 Z"), "viewer-left"),
        ...pair("neck", path("M71 180 C81 185 90 187 98 187 L98 236 L73 236 C73 218 72 198 71 180 Z"), "viewer-left"),
      ],
    },
  ],
  labels: {
    top: "Top of head",
    forehead: "Forehead",
    ...sided({
      temple: "temple",
      eye: "behind eye",
      sinus: "cheek / sinus",
      jaw: "jaw",
      "back-head": "back of head",
      "skull-base": "base of skull",
      neck: "neck",
    }),
    band: "Band around head",
    whole: "Whole head",
  },
  extras: [
    { value: "band", label: "Band around head" },
    { value: "whole", label: "Whole head" },
  ],
};

function sided(parts: Record<string, string>) {
  const out: Record<string, string> = {};
  for (const [base, label] of Object.entries(parts)) {
    out[`${base}-l`] = `Left ${label}`;
    out[`${base}-r`] = `Right ${label}`;
  }
  return out;
}

export function regionLabel(map: MapDef, id: string) {
  if (id.startsWith("custom:")) return id.slice(7);
  return map.labels[id] ?? id;
}

/** Which side(s) of the body a set of region ids falls on. */
export function sideOf(ids: string[]): "left" | "right" | "both" | "centre" | null {
  if (!ids.length) return null;
  const l = ids.some((i) => i.endsWith("-l"));
  const r = ids.some((i) => i.endsWith("-r"));
  if (l && r) return "both";
  if (l) return "left";
  if (r) return "right";
  return "centre";
}
