import { notFound } from "next/navigation";

export const generateStaticParams = () => [{ rest: ["not-found"] }];
export default function CatchAll() {
  notFound();
}
