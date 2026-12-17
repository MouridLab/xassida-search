import { permanentRedirect } from "next/navigation";

// La liste des xassidas est l'accueil : une seule porte.
export default function Khassidas() {
  permanentRedirect("/");
}
