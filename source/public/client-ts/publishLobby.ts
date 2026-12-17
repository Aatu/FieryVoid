/**
 * The lobby page's file loaders (publish.ts): loaders of the files only gamelobby.php loaded, plus the shared ones
 * (publishShared.ts). Imported only by entry/lobby.ts, so the other pages never download this code.
 */
import { createBuyHelp } from './buyHelp';
import { createMapPreview } from './UI/mapPreview';
import { createLobbyEnhancements } from './lobbyEnhancements';
import type { SharedGameData } from './types/gamedata';
import { createGamelobby, createAnimation as createLobbyAnimation, registerGamelobbyBootstrap } from './gamelobby';
import { runLoaders, sharedLoaders, type FileLoaders } from './publishShared';

const lobbyOnlyLoaders: FileLoaders = {
    // Lobby only (batch 47): gamelobby.js defined the lobby's window.gamedata and a stub window.animation, then registered
    // a jQuery ready handler (the React ship-window / system-info bootstrap).
    'client/gamelobby.js': (target) => {
        target.gamedata = createGamelobby() as unknown as SharedGameData; // a LobbyGameData; Window.gamedata is the game page's type (types/gamedata.ts)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        target.animation = createLobbyAnimation() as any;
        registerGamelobbyBootstrap();
    },
    // Lobby page only (batch 46): three object literals.
    'client/lobbyEnhancements.js': (target) => { target.lobbyEnhancements = createLobbyEnhancements(); },
    'client/buyHelp.js': (target) => { target.buyHelp = createBuyHelp(); },
    'client/UI/mapPreview.js': (target) => { target.mapPreview = createMapPreview(); },
};

/** Every loader the lobby page runs. */
export const lobbyLoaders: FileLoaders = { ...sharedLoaders, ...lobbyOnlyLoaders };

/** Load the lobby page's ported files (ported.json's `lobby` list), in order. */
export function loadLobbyFiles(files: readonly string[], target: Window = window): void {
    runLoaders(lobbyLoaders, files, target);
}
