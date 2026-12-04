// Links to a city's "best areas" lists (see guides.js). Used on the home page,
// the city finder pages and the all-areas page.

import { BEST_LISTS, CHEAPEST_LIST, listPath } from "./guides.js";

export default function GuideLinks({ city }) {
  return (
    <ul className="area-link-list guide-links">
      {BEST_LISTS.map((list) => (
        <li key={list.id}>
          <a href={listPath(list, city)}>{`Best for ${list.who}`}</a>
        </li>
      ))}
      <li>
        <a href={listPath(CHEAPEST_LIST, city)}>{`Cheapest within ${CHEAPEST_LIST.minutes} minutes of the centre`}</a>
      </li>
    </ul>
  );
}
