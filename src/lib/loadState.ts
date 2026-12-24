/**
 * "Couldn't load" means a real failure: the request errored, or it's waiting
 * because the device is offline. It is never just "no data yet": on the
 * server and before the first fetch a query has no data and isn't loading,
 * and that must not read as a failure (it would end up in the page's HTML).
 */
export function loadFailed(q: { isError: boolean; isPending: boolean; fetchStatus: string }) {
  return q.isError || (q.isPending && q.fetchStatus === "paused");
}
