export { default, alt, size, contentType } from "./opengraph-image";

// Segment config is not inherited through the re-export above; needed for `output: "export"`.
export const dynamic = "force-static";
