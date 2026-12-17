import { createFileRoute, redirect } from "@tanstack/react-router";

// Short, easy-to-type link for sharing: revmate.co.uk/swap → the swap feed.
// Keeps ?via=fb etc. so Admin → Marketing still sees where visits came from.
export const Route = createFileRoute("/swap")({
  beforeLoad: ({ location }) => {
    throw redirect({ href: `/swaps${location.searchStr ?? ""}`, statusCode: 301 });
  },
});
