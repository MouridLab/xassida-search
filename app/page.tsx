import { HomeExperience } from "@/components/HomeExperience";
import { chiffresDuChant, listeDesXassidas } from "@/lib/xassidas";
import { versDuJour } from "@/lib/vers-du-jour";

export const revalidate = 300;

export default async function Home() {
  const [xassidas, chiffres, vers] = await Promise.all([listeDesXassidas(), chiffresDuChant(), versDuJour()]);
  return <HomeExperience xassidas={xassidas} chiffres={chiffres} vers={vers} />;
}
