/**
 * OPTCG filtered endpoints use URL query keys that differ from JSON property names
 * on card objects. For example, color filtering uses `color=Black`, not `card_color=Black`.
 * Verified against https://optcgapi.com/api/sets/filtered/ and /api/decks/filtered/.
 */
export const FILTERED_QUERY_HINT =
  "Query keys differ from card JSON fields: use **color** (e.g. Black, Red, Yellow) for color filters—not **card_color**. Example: { \"color\": \"Black\", \"card_type\": \"Leader\" }. Combining **set_id** with **card_type** narrows by set; see API docs for other keys.";
