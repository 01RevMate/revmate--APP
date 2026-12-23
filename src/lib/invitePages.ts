// Pages people arrive on from a shared link (/c/stancesunday, /go/parts,
// /i/<name>, /swap-free, /sell-free). Like a Facebook group or WhatsApp
// invite, guests see only the invite: no menus, search or bottom bar.
const INVITE_PAGE = /^\/((c|go|i)\/[^/]+|swap-free|sell-free)\/?$/;

export function isInvitePath(pathname: string): boolean {
  return INVITE_PAGE.test(pathname);
}
