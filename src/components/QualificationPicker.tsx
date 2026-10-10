"use client";

import { useState } from "react";
import Select from "./Select";
import { OTHER_TYPE, QUALIFICATION_TYPE_OPTIONS } from "@/lib/qualification-types";

const input =
  "w-full rounded-lg border border-line bg-card px-3.5 py-2.5 text-sm text-fg outline-none placeholder:text-faint focus:border-brand";

// Dropdown of common document types, with an "Other" choice that opens a box to type your own.
// The text that ends up in the hidden field named "label" is what the server stores as the document's label.
export default function QualificationPicker({ required = false, idPrefix }: { required?: boolean; idPrefix: string }) {
  const [kind, setKind] = useState("");
  const [other, setOther] = useState("");
  const label = kind === OTHER_TYPE ? other.trim() : kind;

  return (
    <div className="space-y-2">
      <input type="hidden" name="label" value={label} />
      <Select
        id={`${idPrefix}-type`}
        name="_kind"
        required={required}
        placeholder="What are you uploading?"
        searchable
        options={QUALIFICATION_TYPE_OPTIONS}
        onChange={setKind}
      />
      {kind === OTHER_TYPE && (
        <input
          value={other}
          onChange={(e) => setOther(e.target.value)}
          required={required}
          maxLength={80}
          placeholder="Describe the document, e.g. Welding safety card"
          aria-label="Describe the document"
          className={input}
        />
      )}
    </div>
  );
}
