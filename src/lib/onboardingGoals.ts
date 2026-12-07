import { COMMUNITY_URL } from "./communityHome";

export type OnboardingGoal = "swaps" | "sell" | "buy" | "community" | "help";

export const ONBOARDING_GOALS = [
  { id: "swaps", label: "Swap my car", action: "Find car swaps", steps: ["Browse cars and swap wishes", "Tap ‘Swap with my car’ on an advert", "Send your car details and discuss in Messages"] },
  { id: "sell", label: "Sell a car or part", action: "Create an advert", steps: ["Choose your car or part", "Add photos, details and a price", "Post your advert and reply to enquiries"] },
  { id: "buy", label: "Find a car or parts", action: "Open Buy & Sell", steps: ["Search cars or parts", "Open an advert to see the photos and details", "Message the seller when you're interested"] },
  { id: "community", label: "See the feed & chat", action: "Open the feed", steps: ["See everyone's posts in All Cars", "Tap Comment to join a conversation", "Add your car in Garage and share a post"] },
  { id: "help", label: "Research cars & faults", action: "Explore car faults", steps: ["Search your make and model", "Read common faults and owners' experiences", "Ask the community about your car"] },
] as const;

export function onboardingDestination(goal: OnboardingGoal) {
  switch (goal) {
    case "swaps": return "/swaps";
    case "sell": return "/sell";
    case "buy": return "/marketplace";
    case "help": return "/issues";
    case "community": return COMMUNITY_URL;
  }
}

/** Only this exact listing intent can override the standard welcome destination. */
export function isSwapAdvertResume(pathname: string, swap: unknown): boolean {
  return (pathname === "/sell" || pathname === "/sell/") && (swap === true || swap === "true");
}
