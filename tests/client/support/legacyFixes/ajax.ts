/** Legacy patches for the ts-client-fixes "ajaxInterface" worker (see ../legacyFixes.ts for the format and why). */
import type { LegacyFix } from '../legacyFixes';

const FACTION_WHY = 'getShipsForFaction/_sendRequest: faction loads have their own busy flag (a faction picked during a poll was never sent)';

export const ajaxFixes: LegacyFix[] = [
    {
        file: 'client/ajaxInterface.js',
        why: FACTION_WHY,
        find: `    submiting: false,\n`,
        replace: `    submiting: false,\n    submitingFaction: false,\n`
    },
    {
        file: 'client/ajaxInterface.js',
        why: FACTION_WHY,
        find: `        if (this.submiting) {
            this.nextFaction = { factionRequest, callback, errorCallback };`,
        replace: `        if (this.submitingFaction) {
            this.nextFaction = { factionRequest, callback, errorCallback };`
    },
    {
        file: 'client/ajaxInterface.js',
        why: FACTION_WHY,
        find: `            console.warn('_sendRequest called with empty faction, ignoring');
            this.submiting = false;`,
        replace: `            console.warn('_sendRequest called with empty faction, ignoring');
            this.submitingFaction = false;`
    },
    {
        file: 'client/ajaxInterface.js',
        why: FACTION_WHY,
        find: `        this.currentFaction = factionRequest;
        this.nextFaction = null;
        this.submiting = true;

        // Cache-bust`,
        replace: `        this.currentFaction = factionRequest;
        this.nextFaction = null;
        this.submitingFaction = true;

        // Cache-bust`
    },
    {
        file: 'client/ajaxInterface.js',
        why: FACTION_WHY,
        find: `                this.currentFaction = null;
                this.submiting = false;`,
        replace: `                this.currentFaction = null;
                this.submitingFaction = false;`
    },
];
