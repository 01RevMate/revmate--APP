import type { ChargerOutcome } from "@/lib/chargerReports";

// Plain-English quick fixes for the things that go wrong at public chargers. Safe, general steps
// only: nothing that involves opening a charger or touching high-voltage parts.

export type HelpTopic = {
  id: Exclude<ChargerOutcome, "worked">;
  title: string;
  steps: string[];
};

export const CHARGER_HELP: HelpTopic[] = [
  {
    id: "payment",
    title: "Card reader or payment not working",
    steps: [
      "Try tapping your phone or watch (Apple Pay or Google Pay) instead of the card, or the other way round.",
      "Try the operator's app or a charge card/RFID if you have one. Many rapid chargers start from the app even when the reader is down.",
      "Look for a QR code on the charger: it often opens a web payment page with no app needed.",
      "Call the helpline number printed on the charger. Rapid chargers (50 kW and over) must take contactless and have a free 24/7 helpline by law.",
      "Still stuck? Report it here so the next driver knows, then try another charger nearby.",
    ],
  },
  {
    id: "wont_start",
    title: "Charger won't start",
    steps: [
      "Stop the session (on the screen or app), unplug, then plug in again firmly until it clicks.",
      "Unlock the car, then lock it again. Some cars won't start charging while locked or while a charge timer is set.",
      "Check the car's charge settings: scheduled charging, a charge limit already reached, or a departure time can stop it starting.",
      "Try the other connector or the other side of the unit if there is one.",
      "Call the helpline on the charger: they can often restart it remotely.",
    ],
  },
  {
    id: "slow",
    title: "Charging slowly",
    steps: [
      "Most EVs slow down a lot above about 80%. Unplugging at 80% and moving on is often quicker.",
      "A cold battery charges slowly. If your car can, set navigation to the charger so it warms the battery on the way.",
      "Some chargers share power between two cars. If someone's plugged in next to you, the speed can drop.",
      "The number on the charger is its top speed. Your car's own maximum may be lower.",
      "Very slow from a low battery on a rapid charger? Report it: the unit may be faulty or limited.",
    ],
  },
  {
    id: "broken",
    title: "Charger out of order",
    steps: [
      "Report it here so other drivers don't make the trip.",
      "Call the helpline on the charger and give them the charger ID printed on it.",
      "Check the map for another charger nearby before your range gets too low.",
    ],
  },
  {
    id: "blocked",
    title: "Bay blocked",
    steps: [
      "Check for signs: some bays are customers only or time-limited, and car parks may let you report it.",
      "Don't block other bays or leave the cable across a walkway while you wait.",
      "Report it here so other drivers know to expect it.",
    ],
  },
  {
    id: "queue",
    title: "Queue to charge",
    steps: [
      "Ask the drivers charging roughly how long they'll be. Most are happy to say.",
      "Look at the map for another charger nearby: a slightly slower one with no queue is often quicker.",
      "Report the queue so others can plan.",
    ],
  },
];

export const helpFor = (id: string | null | undefined) =>
  CHARGER_HELP.find((h) => h.id === id) ?? null;
