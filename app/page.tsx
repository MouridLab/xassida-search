import { HomeExperience } from "@/components/HomeExperience";
import { listeDesXassidas } from "@/lib/xassidas";

export const revalidate = 300;

export default async function Home() {
  return <HomeExperience xassidas={await listeDesXassidas()} />;
}
