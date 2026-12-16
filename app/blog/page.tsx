import Catalog from "../gallery";
import { selection, articles } from "../posts";

import { meta } from "../meta";
export const metadata = meta("Blogs", "/blog");
export default function Page() {
  return <Catalog items={selection(articles)} blog />;
}
