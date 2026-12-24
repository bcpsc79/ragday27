// Sample photos shown until the batch uploads its own. Plain files in
// public/rd/gallery-demo, made from the photos already on the homepage. See
// public/rd/img/photos/CREDITS.md.
import type { Photo } from "./gallery-shared";

const SIZES = [
  [1600, 1600], [1600, 1600], [2000, 2000], [1280, 720], [1600, 1600], [2000, 1754],
  [1600, 1600], [1600, 1600], [1600, 1600], [2000, 2000], [537, 537],
];

export const DEMO_PHOTOS: Photo[] = SIZES.map(([width, height], i) => ({
  id: `demo-${i + 1}`,
  url: `/rd/gallery-demo/${i + 1}.avif`,
  // The grid shows photos large, so the samples use the full file.
  thumb: `/rd/gallery-demo/${i + 1}.avif`,
  width,
  height,
  caption: "",
  album: { id: "demo", name: "Sample photos" },
  createdAt: "",
  reactions: {},
  mine: [],
  uploader: null,
  canDelete: false,
  demo: true,
}));
