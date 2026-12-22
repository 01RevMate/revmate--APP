import { isPublicPath } from "@/components/AuthGate";
import { meetShareImage } from "@/lib/meetCovers";
import { breadcrumbs, pickShareImage, seo, summarise, absoluteUrl } from "@/lib/seo";
import type {
  fetchGarageCarSeo,
  fetchGroupSeo,
  fetchMeetSeo,
  fetchPostSeo,
  fetchProfileSeo,
} from "@/lib/seoData";
import { displayUsername, displayUsernameWithoutAt } from "@/lib/usernames";
import type { Car, CarFault } from "@/lib/cars";
import { isPublicReadablePost } from "@/lib/publicPost";

// Head tags for shareable pages. Pages that need an account (see AuthGate)
// still get rich link previews, but stay out of Google until they're
// viewable signed out — otherwise Google would index the join screen.

type Loaded<F extends (...args: never[]) => unknown> = Awaited<ReturnType<F>>;
const indexable = (path: string) => isPublicPath(path);

export function postHead(postId: string, post: Loaded<typeof fetchPostSeo>) {
  const path = `/posts/${postId}`;
  if (!post) {
    return seo({
      title: "Post — RevMate",
      description:
        "This post isn't available. See what the RevMate car community is talking about.",
      path,
      noindex: true,
    });
  }
  const author = post.profiles ? displayUsername(post.profiles.username) : "A RevMate member";
  const firstLine = summarise(post.body, 70) || "Photos";
  const images = [...(post.post_images ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((image) => image.image_url);
  return seo({
    title: `${author} on RevMate: “${firstLine}”`,
    description: post.body || `${author} shared a post on RevMate.`,
    path,
    // Advert posts keep their photos on the advert.
    image: pickShareImage(...images, ...(post.listings?.photos ?? [])),
    type: "article",
    // Match visitor access: public faults and active adverts, not private discussions.
    noindex: !isPublicReadablePost(post),
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "SocialMediaPosting",
        headline: firstLine,
        articleBody: post.body,
        datePublished: post.created_at,
        url: absoluteUrl(path),
        author: post.profiles
          ? {
              "@type": "Person",
              name: author,
              url: absoluteUrl(`/u/${displayUsernameWithoutAt(post.profiles.username)}`),
            }
          : undefined,
      },
      // A fixed fault is a question with an accepted answer.
      ...(post.issue_status === "resolved" && post.issue_fix
        ? [
            {
              "@context": "https://schema.org",
              "@type": "QAPage",
              mainEntity: {
                "@type": "Question",
                name: firstLine,
                text: post.body,
                dateCreated: post.created_at,
                answerCount: 1,
                acceptedAnswer: { "@type": "Answer", text: post.issue_fix, url: absoluteUrl(path) },
              },
            },
          ]
        : []),
    ],
  });
}

export function profileHead(username: string, profile: Loaded<typeof fetchProfileSeo>) {
  // Canonical address uses the member's real handle, however the link was typed.
  const handle = displayUsername(profile?.username ?? username);
  const path = `/u/${displayUsernameWithoutAt(profile?.username ?? username)}`;
  if (!profile) {
    return seo({
      title: `${handle} — RevMate`,
      description: "This profile isn't available on RevMate.",
      path,
      noindex: true,
    });
  }
  const cars = profile.cars.map((car) => `${car.make} ${car.model}`);
  const description =
    profile.bio ||
    (cars.length
      ? `${handle} drives ${cars.slice(0, 3).join(", ")}. See their garage, builds and posts on RevMate.`
      : `See ${handle}'s garage, builds and posts on RevMate.`);
  return seo({
    title: `${handle}${cars[0] ? ` · ${cars[0]}` : ""} — RevMate`,
    description,
    path,
    image: pickShareImage(profile.cars[0]?.photo_url, profile.cover_photo_url, profile.avatar_url),
    type: "profile",
    noindex: !profile.isPublic,
    extraMeta: [
      { property: "profile:username", content: displayUsernameWithoutAt(profile.username) },
    ],
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      mainEntity: {
        "@type": "Person",
        name: handle,
        alternateName: displayUsernameWithoutAt(profile.username),
        ...(profile.bio ? { description: profile.bio } : {}),
        ...(profile.avatar_url ? { image: profile.avatar_url } : {}),
        url: absoluteUrl(path),
      },
    },
  });
}

export function garageCarHead(
  username: string,
  carId: string,
  car: Loaded<typeof fetchGarageCarSeo>,
) {
  const handle = displayUsername(car?.ownerUsername ?? username);
  const path = `/u/${displayUsernameWithoutAt(car?.ownerUsername ?? username)}/cars/${carId}`;
  if (!car) {
    return seo({
      title: `${handle}'s car — RevMate`,
      description: "This car isn't available on RevMate.",
      path,
      noindex: true,
    });
  }
  const name = [car.year, car.make, car.model, car.generation].filter(Boolean).join(" ");
  const title = `${car.nickname ? `“${car.nickname}” · ` : ""}${name} — ${handle} on RevMate`;
  const description =
    car.bio ||
    [
      `${handle}'s ${name}`,
      car.spec,
      car.horsepower ? `${car.horsepower}hp` : null,
      "See the build, mods and photos on RevMate.",
    ]
      .filter(Boolean)
      .join(" · ");
  return seo({
    title,
    description,
    path,
    image: pickShareImage(car.photo_url),
    imageAlt: name,
    noindex: !car.isPublic,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Car",
      name,
      brand: { "@type": "Brand", name: car.make },
      model: car.model,
      ...(car.year ? { vehicleModelDate: String(car.year) } : {}),
      ...(car.photo_url ? { image: car.photo_url } : {}),
      url: absoluteUrl(path),
    },
  });
}

export function groupHead(slug: string, group: Loaded<typeof fetchGroupSeo>) {
  const path = `/groups/${slug}`;
  if (!group) {
    return seo({
      title: "Group — RevMate",
      description: "This group isn't available on RevMate.",
      path,
      noindex: true,
    });
  }
  const car = [group.make_name, group.model_name].filter(Boolean).join(" ");
  return seo({
    title: `${group.name}${car && !group.name.includes(car) ? ` · ${car}` : ""} — RevMate Group`,
    description:
      group.description ||
      `Join ${group.name} on RevMate: ${group.member_count} ${group.member_count === 1 ? "member" : "members"}${car ? ` talking ${car}` : ""}.`,
    path,
    noindex: group.visibility === "private" || !indexable(path),
    jsonLd: breadcrumbs([
      { name: "Groups", path: "/groups" },
      { name: group.name, path },
    ]),
  });
}

export function meetHead(meetId: string, meet: Loaded<typeof fetchMeetSeo>) {
  const path = `/meets/${meetId}`;
  if (!meet) {
    return seo({
      title: "Car Meet — RevMate",
      description: "Find car meets near you on RevMate.",
      path,
      noindex: true,
    });
  }
  const when = new Date(meet.starts_at).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/London",
  });
  return seo({
    title: `${meet.cancelled_at ? "Cancelled: " : ""}${meet.title} · ${when} — RevMate Car Meet`,
    description: `${when} at ${meet.location_name}. ${meet.description || "See who's going and RSVP on RevMate."}`,
    path,
    image: pickShareImage(
      meetShareImage({ id: meetId, title: meet.title, cover_url: meet.cover_url }),
    ),
    noindex: !indexable(path),
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Event",
      name: meet.title,
      startDate: meet.starts_at,
      ...(meet.ends_at ? { endDate: meet.ends_at } : {}),
      eventStatus: meet.cancelled_at
        ? "https://schema.org/EventCancelled"
        : "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: {
        "@type": "Place",
        name: meet.location_name,
        address: meet.address || meet.location_name,
      },
      ...(meet.description ? { description: meet.description } : {}),
      image: meetShareImage({ id: meetId, title: meet.title, cover_url: meet.cover_url }),
      url: absoluteUrl(path),
    },
  });
}

/** Cost text for a fault, only when a source backs it (never an unsourced estimate). */
export function faultCostText(
  fault: Pick<CarFault, "typical_cost_low" | "typical_cost_high"> & {
    cost_source_url?: string | null;
  },
) {
  if (!fault.cost_source_url) return null;
  if (fault.typical_cost_low == null || fault.typical_cost_high == null) return null;
  return `£${fault.typical_cost_low}–£${fault.typical_cost_high}`;
}

/**
 * Car research page: the real car name, its top faults in the description, and the faults as a
 * schema.org ItemList (fault and what to do about it) so search engines can read them.
 */
export function carPageHead(
  params: { make: string; model: string; generation: string },
  loaded: { ok: true; data: { car: Car | null; faults: CarFault[] } } | { ok: false } | undefined,
) {
  const pretty = [params.make, params.model, params.generation]
    .map((p) => p.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()))
    .join(" ");
  const path = `/cars/${params.make}/${params.model}/${params.generation}`;
  const data = loaded?.ok ? loaded.data : null;
  const car = data?.car ?? null;
  const name = car ? `${car.make} ${car.model} ${car.generation}` : pretty;
  const faults = data?.faults ?? [];
  const faultNames = faults.slice(0, 3).map((f) => f.title);
  const description = faultNames.length
    ? `${name}: common faults include ${faultNames.join(", ")}. Specs, how owners fixed them, and cars for sale in the UK.`
    : `${name}: specs, common faults and how owners fixed them, and cars for sale in the UK.`;
  const faultList = faults.length
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: `Common faults: ${name}`,
        numberOfItems: faults.length,
        itemListElement: faults.map((fault, index) => {
          const cost = faultCostText(fault);
          const text = [fault.description, cost ? `Typical cost: ${cost}.` : null]
            .filter(Boolean)
            .join(" ");
          return {
            "@type": "ListItem",
            position: index + 1,
            name: fault.title,
            ...(text ? { description: summarise(text, 400) } : {}),
            ...(fault.source_url ? { url: fault.source_url } : {}),
          };
        }),
      }
    : null;
  return seo({
    title: `${name} — specs, common faults & for sale | RevMate`,
    description,
    path,
    jsonLd: [
      breadcrumbs([
        { name: "Cars", path: "/cars" },
        { name, path },
      ]),
      ...(faultList ? [faultList] : []),
    ],
  });
}
