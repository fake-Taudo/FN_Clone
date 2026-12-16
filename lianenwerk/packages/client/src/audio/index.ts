// Einstieg in Ton und Musik: eine Engine, ein Musik-Spieler für die ganze App.
import { audio } from "./engine";
import { MusicPlayer } from "./music";

export { audio };
export const music = new MusicPlayer(audio);
