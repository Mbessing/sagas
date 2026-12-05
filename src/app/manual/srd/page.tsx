import { redirect } from "next/navigation";

/** The SRD reference is part of the Library now. */
export default function SrdPage() {
  redirect("/manual/library");
}
