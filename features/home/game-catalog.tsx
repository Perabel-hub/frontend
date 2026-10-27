import Link from "next/link";
import { ArrowRight, Gamepad2 } from "lucide-react";
import { games } from "@/config/games";

// Rendered on the server; interactive account UI is composed around it.
export function GameCatalog() {
  return (
    <section className="game-catalog" aria-labelledby="game-catalog-title">
      <h2 id="game-catalog-title">가볍게 즐기는 플레이</h2>
      <ul>
        {games.map(game => (
          <li key={game.id}>
            <Link className="game-card-link" href={game.href}>
              <Gamepad2 size={25} aria-hidden="true" />
              <span><strong>{game.title}</strong><span>{game.description}</span></span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
