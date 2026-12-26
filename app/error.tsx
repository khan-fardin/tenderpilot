"use client";
import { Button, PageHead } from "@/components/ui";
export default function ErrorPage({ reset }: { reset: () => void }) { return <><PageHead title="Something went wrong"><p>Your saved work is still in this browser. Try again, or reset the demo at Data.</p></PageHead><Button onClick={reset}>Try again</Button></>; }
