import { Sommaire } from "@/components/xassida/Sommaire";
import { listeDesXassidas } from "@/lib/xassidas";

export const metadata = { title: "Les xassidas" };
export const revalidate = 300;

export default async function PageSommaire() {
  return <Sommaire xassidas={await listeDesXassidas()} />;
}
