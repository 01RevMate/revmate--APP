/** How close to the newest message still counts as reading the end of a chat. */
export const NEAR_END = 120;

/** Whether a new message should scroll the chat, or leave someone reading older ones alone. */
export function shouldFollowChat({
  opening,
  mine,
  fromEnd,
}: {
  opening: boolean;
  mine: boolean;
  fromEnd: number;
}) {
  return opening || mine || fromEnd < NEAR_END;
}
