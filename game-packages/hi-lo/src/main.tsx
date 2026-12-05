import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { GameHostProvider } from "@spinverse/game-sdk";
import "@spinverse/game-sdk/base.css";
import "./fonts";
import { HiLoGame } from "./HiLoGame";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GameHostProvider gameId="hi-lo">
      <HiLoGame />
    </GameHostProvider>
  </StrictMode>,
);
