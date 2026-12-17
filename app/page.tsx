import { HomeExperience } from "@/components/HomeExperience";
import { listerCalages } from "@/lib/calages-serveur";

export default async function Home() {
  return <HomeExperience pretes={await listerCalages()} />;
}
