"use client";

import { MozButton, MozInputText } from "@/components/acorn/acorn";
import { IMAGE_ACCEPT, IMAGE_HINT } from "@/lib/images";

export function PhotoField() {
  return (
    <>
      <MozInputText
        name="photo"
        label="Profile picture"
        description={IMAGE_HINT}
        type="file"
        accept={IMAGE_ACCEPT}
        required
      />
      <MozButton type="submit">Save photo</MozButton>
    </>
  );
}
