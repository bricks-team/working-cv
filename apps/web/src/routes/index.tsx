import { createFileRoute } from "@tanstack/react-router";
import { HomeContent } from "~/app/(public)/_components/home-content";

export const Route = createFileRoute("/")({
  component: HomeContent,
});
