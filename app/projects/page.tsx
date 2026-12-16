import Catalog from "../gallery";
import { selection } from "../posts";
import { projects } from "../data";
import { meta } from "../meta";
export const metadata = meta("Projects", "/projects");
export default function Page() {
  return <Catalog items={selection(projects)} />;
}
