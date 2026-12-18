import { HomeExperience } from "@/components/HomeExperience";
import { chiffresDuChant, listeDesXassidas } from "@/lib/xassidas";
import { versDuJour, versQuiDefilent } from "@/lib/vers-du-jour";

export const revalidate = 300;

export default async function Home() {
  const [xassidas, chiffres, vers, defile] = await Promise.all([
    listeDesXassidas(),
    chiffresDuChant(),
    versDuJour(),
    versQuiDefilent(),
  ]);
  return <HomeExperience xassidas={xassidas} chiffres={chiffres} vers={vers} defile={defile} />;
}
