import { HomeExperience } from "@/components/HomeExperience";
import { chiffresDuChant, listeDesXassidas } from "@/lib/xassidas";

export const revalidate = 300;

export default async function Home() {
  const [xassidas, chiffres] = await Promise.all([listeDesXassidas(), chiffresDuChant()]);
  return <HomeExperience xassidas={xassidas} chiffres={chiffres} />;
}
