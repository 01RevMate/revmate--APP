// This only classifies rows already returned by ordinary, RLS-protected reads.
// It never grants database access or opens private member actions.
export type PublicPostCandidate = {
  issue_status?: string | null;
  category?: string;
  audience?: string;
  group_id?: string | null;
  listings?: { status: string } | null;
};

export function isPublicReadablePost(post: PublicPostCandidate | null | undefined): boolean {
  if (!post || post.group_id || post.audience !== "public") return false;
  return Boolean(post.issue_status) ||
    (post.category === "for_sale" && post.listings?.status === "active");
}