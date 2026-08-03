import "~/styles/globals.css";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { router } from "~/router";

function ApplicationShell() {
  return <RouterProvider router={router} />;
}

const root = document.querySelector("#root");
if (!root) {
  throw new Error("Application root is missing");
}

createRoot(root).render(
  <StrictMode>
    <ApplicationShell />
  </StrictMode>,
);
