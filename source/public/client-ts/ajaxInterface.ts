
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { Ship } from './model/ship';
import type { CritCatalogue, PreBattleBucket, PreBattleDamage } from './types/preBattleDamage';
import type { EWEntry, FireOrder, MovementEntry, PowerEntry } from './types/entries';
import type { ShipSystemData } from './types/system';
import type { PhpMap, SavedFleetUnit } from './types/ship';
import type { ServerGameData } from './types/gamedata';
import type { ShipSystem } from './model/shipSystem';
import { entriesNewestFirst, getMoves, getSystemAt, items, valuesOf } from './model/accessors';
type Any = any;

/* Server traffic (types holes 48). Replies are typed at the boundary from what this file and its callers read (the PHP
   side was read only to learn the shapes); `error` is Debug::clientMessage's text on a failure reply. */
type ErrorReply = { error?: string; code?: number; logid?: number };
/** A reply parseServerData / confirm.exception take whole: game data (gamedata.php, slot.php, allgames.php...), or an error. */
type ServerReply = ErrorReply & { chatIds?: unknown } & Record<string, unknown>;
/** gamelobbyloader.php: the faction's blueprint file (static/json/<faction>.json), reshaped by gamedata.parseShips. */
type FactionShipsReply = ErrorReply & Record<string, unknown>;
/* errorAjax's text. With no xhr the caller had a reply and passes the server's own error message as errorThrown (gamedata.php's
   {"error": ...} - an order refusal, say): that is what the player needs to read. With an xhr the request itself failed:
   say so in plain words, as jQuery's textStatus (timeout / parsererror / abort / error) and the HTTP status tell it. */
export function requestErrorText(xhr: { status?: number } | null, textStatus: string | null, errorThrown: unknown): string {
    if (!xhr && typeof errorThrown === 'string' && errorThrown !== '') return errorThrown;
    if (textStatus === 'timeout') return 'The server did not answer in time. Please try again.';
    if (textStatus === 'parsererror') return 'The server\'s reply could not be read.';
    if (textStatus === 'abort') return 'The request to the server was cancelled.';
    if (xhr && xhr.status) return 'The server answered with an error (HTTP ' + xhr.status + ').';
    return 'Could not reach the server.';
}
type AjaxErrorCallback = (xhr: JQuery.jqXHR | null, status: string | null, error: string) => void;
type FactionCallback = (data: FactionShipsReply) => void;
interface PendingFactionRequest { factionRequest: string; callback: FactionCallback; errorCallback: AjaxErrorCallback }
/** getSavedFleets.php: tac_saved_list rows (DBManager::getSavedFleets). */
export interface SavedFleetRow { id: number; name: string; userid: number; points: number; isPublic: number | boolean; hasDamage?: number | boolean; hasCrits?: number | boolean }
type SavedFleetsReply = ErrorReply & { fleets?: SavedFleetRow[]; success?: boolean };
/** loadSavedFleet.php; gamedata.doLoadFleet reshapes `ships`. */
export type LoadFleetReply = ErrorReply & { success?: boolean; list?: SavedFleetRow | null; ships?: Array<SavedFleetUnit | null>; /* ships: the saved fleet's raw unit rows (server JSON, before new Ship); null for a hole */ critDesc?: Record<string, string>; critTransient?: Record<string, boolean>; systemEnhancementNotice?: unknown };
// TYPE-ODDITY: a failed or empty load calls back with [] rather than a reply (cast: every reply field is optional and reads undefined on it).
// critDesc: a PHP map, [] when empty.
type LoadFleetCallback = (response: LoadFleetReply) => void;

/* Pick Random Fleet (plans/RANDOM_FLEET_DESIGN.md): randomFleet.php's request and answer (Manager::composeRandomFleet). */
/** One unit already in the slot: ONE unit's cost (enhancements folded in, the lobby's pointCost) and a bulk row's count. */
export interface RandomFleetBought { phpclass: string; flightSize: number | null; count: number; cost: number }
/** left: the points left to spend, or -1 for a slot with no limit (the server composes 3,500 then); isd: the Store's ISD box. */
export interface RandomFleetRequest { gameid: number; slotid: number; faction: string; isd: number | null; left: number; bought: RandomFleetBought[] }
/** A composed flight's half load of missiles (FleetComposer::ordnanceOf): an enhancement row, or every rack's rounds of a mode. */
export type RandomFleetOrdnance = { kind: 'magazine'; enh: string; count: number; price: number }
    | { kind: 'rack'; name: string; mode: number | string; amount: number; launchers: number; price: number };
/** One unit FleetComposer picked; pointCost is the catalogue's (a flight's for six craft), its missiles apart. */
export interface RandomFleetUnit { phpclass: string; name: string; flightSize: number | null; pointCost: number; ordnance: RandomFleetOrdnance | null }
export type RandomFleetReply = ErrorReply & { units?: RandomFleetUnit[]; points?: number; problems?: string[] };
export interface LoadFleetOptions { includeDamage?: boolean; includeCriticals?: boolean }
interface SaveFleetOptions { includeTransient?: boolean }
/** The fleet-name input's `.val()` (savedFleets.ts). */
type SavedFleetName = string | number | string[] | undefined;
/** changeAvailabilityFleet.php (Manager::changeAvailabilityFleet). */
type FleetPublicReply = ErrorReply & { id?: number; success?: boolean; newStatus?: number | boolean };
type GD = Window['gamedata'];
/** The gamedata.php POST (construcGamedata / autoComposeCpuFleet); `ships` is the JSON of the ship rows. */
interface GamedataPost {
    turn: GD['turn']; phase: GD['gamephase']; activeship: GD['activeship']; gameid: GD['gameid']; playerid: GD['thisplayer'];
    slotid: GD['selectedSlot']; status?: GD['status']; ships: string; autoCompose?: number; faction?: string; cpuSlot?: number;
}
/** A system row of a ship POST. The builders send different subsets: a fighter flight's row has `systems` (its craft's rows), a
    ship system's has power / fireOrders / ammo; construcGamedata2 sends only id plus orders. */
interface SystemRowPost {
    id: number; power?: PowerEntry[]; fireOrders?: FireOrder[]; ammo?: AmmoPost;
    individualNotesTransfer?: ShipSystemData['individualNotesTransfer']; systems?: SystemRowsPost;
}
/** TYPE-ODDITY: an `Array()` filled at for...in keys (system ids, craft keys): numeric strings, so JSON gives an array with null
    holes at the missing ids (PHP reads it by index). The jump-gate branch sends `{}` instead (one entry, no holes). Typed as the
    string-keyed map it is written as. */
type SystemRowsPost = Record<string, SystemRowPost>;
/** A launcher's rounds per missile key (an `Array()` filled at missileArray's keys, as SystemRowsPost). */
type AmmoPost = Record<string, number>;
type Officers = Window['officers'];
/** A ship row of the save-fleet POST (constructSavedShips) and the gamedata.php POST (construcGamedata), built field by field;
    the optional fields are sent only when set. */
import type { ShipCustomization } from './renderer/playerEditable';

interface ShipRowPost {
    phpclass: Ship['phpclass']; userid: Ship['userid']; team: Ship['team']; id: Ship['id']; name: Ship['name'];
    pointCostEnh: Ship['pointCostEnh']; pointCostEnh2: Ship['pointCostEnh2']; slot?: Ship['slot'];
    variantVersionId?: number; bulkBuy?: number; reinforcement?: true; customization?: ShipCustomization; systems: SystemRowsPost; movement?: MovementEntry[]; EW?: EWEntry[];
    flightSize?: number; enhancementOptions?: Ship['enhancementOptions']; preBattleDamage?: PreBattleDamage;
    systemEnhancements?: Ship['systemEnhancements']; officerTransfers?: ReturnType<Officers['transferClaims']>;
    analystScan?: NonNullable<ReturnType<Officers['analystClaim']>>; electricianShunt?: NonNullable<ReturnType<Officers['shuntClaim']>>;
    fighterMission?: NonNullable<ReturnType<Window['fighterMissions']['claim']>>;
    arrivalVia?: number; arrivalSpeed?: number; arrivalHangar?: number;
}
/** groupSaveableShips' row: the representative ship and every unit it stands for. */
interface SaveGroup { ship: Ship; members: Ship[] }
/** constructSavedShips' payload; saveFleet turns `ships` into its JSON before posting. */
interface SavedFleetPost { name: SavedFleetName; userid: number; points: number; isPublic: boolean; ships: ShipRowPost[] | string }
/** ajaxWithRetry's options: jQuery's settings plus the retry knobs. The callbacks are methods, so each caller names its own
    reply type (method params are bivariant); errorAjax is also called with a null xhr and status. */
export interface RetryAjaxOptions extends Omit<JQuery.AjaxSettings, 'success' | 'error' | 'complete'> {
    retryCodes?: number[];
    maxAttempts?: number;
    success?(data: unknown, textStatus: string, xhr: JQuery.jqXHR): void;
    error?(xhr: JQuery.jqXHR | null, textStatus: string | null, errorThrown: string): void;
    complete?(xhr: JQuery.jqXHR, status: string): void;
}
type ChatPollWindow = { fvChatPoll?: { observe?: (ids: unknown) => void } };

export function createAjaxInterface() {
return {

    poll: null as ReturnType<typeof setTimeout> | null,
    pollActive: false,
    pollcount: 0,
    submiting: false,

    // Home screen
    submitingGames: false,
    currentRequest: null as object | null,
    nextRequest: null as object | null,
    lastRequestTimeGames: 0,
    debounceDelayGames: 300,

    // Fleet selection
    // ts-client-fixes: faction loads have their own busy flag. Legacy shared `submiting` with polls and submits: a faction
    // picked while a poll ran was parked in nextFaction and never sent (the Store said "Loading ships…" for good), and a
    // faction load refused a Ready / fleet save and cleared a poll's flag on completion.
    submitingFaction: false,
    currentFaction: null as string | null,
    nextFaction: null as PendingFactionRequest | null,
    lastClickTime: {} as Record<string, number>,
    debounceDelay: 300,

    // GLOBAL AJAX SERIAL QUEUE 🔥
    requestQueue: Promise.resolve() as Promise<void>,

    // Blocking overlay helpers to prevent navigation during critical submissions
    showBlockingOverlay: function () {
        let overlay = document.getElementById('global-blocking-overlay');
        if (overlay) {
            overlay.style.display = 'flex';
        }
    },

    hideBlockingOverlay: function () {
        let overlay = document.getElementById('global-blocking-overlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
    },
    /*
    // Blocking overlay helpers to prevent navigation during critical submissions
    showLoadingOverlay: function () {
        var overlay = document.getElementById('global-loading-overlay');
        if (overlay) {
            overlay.style.display = 'flex';
        }
    },

    hideLoadingOverlay: function () {
        var overlay = document.getElementById('global-loading-overlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
    },    
    */
    getShipsForFaction: function (factionRequest: string, callback: FactionCallback, errorCallback: AjaxErrorCallback) {
        //the Ship Variants pool: its ships came with the page (gamelobby.php), not from gamelobbyloader.php
        if (window.variantBlueprints && factionRequest === window.variantBlueprints.pool) {
            callback({ [factionRequest]: window.variantBlueprints.buyable[factionRequest] ?? {} } as Parameters<FactionCallback>[0]);
            return;
        }
        const now = Date.now();

        if (this.lastClickTime[factionRequest] &&
            now - this.lastClickTime[factionRequest] < this.debounceDelay) {
            return;
        }
        this.lastClickTime[factionRequest] = now;

        if (this.submitingFaction) { // ts-client-fixes: own flag (see submitingFaction)
            this.nextFaction = { factionRequest, callback, errorCallback };
            return;
        }

        if (factionRequest === this.currentFaction) return;

        // Caching disabled to fix ship display issues. 
        // Relies on HTTP Caching (ETag/304) implemented in gamelobbyloader.php
        /*
        // Check client-side cache first
        const cacheKey = 'fv_ships_' + factionRequest;
        try {
            const cached = sessionStorage.getItem(cacheKey);
            if (cached) {
                const parsed = JSON.parse(cached);
                // Cache is valid for the session, serve immediately
                callback(parsed);
                return;
            }
        } catch (e) {
            // Cache read failed, proceed with request
            console.warn('Cache read failed:', e);
        }
        */

        this._sendRequest(factionRequest, callback, errorCallback);
    },

    _sendRequest: function (factionRequest: string, callback: FactionCallback, errorCallback: AjaxErrorCallback): void {
        // Validate faction before sending request
        if (!factionRequest) {
            console.warn('_sendRequest called with empty faction, ignoring');
            this.submitingFaction = false;
            return;
        }

        this.currentFaction = factionRequest;
        this.nextFaction = null;
        this.submitingFaction = true;

        // Cache-bust per faction: append the static JSON file's version (mtime,
        // emitted into window.factionVersions by gamelobby.php) to the URL. A new
        // patch regenerates static/json/<faction>.json with a fresh mtime, so the
        // URL changes and the browser cannot serve a stale cached response —
        // robust where ETag/Last-Modified revalidation gets skipped (mobile/BFCache).
        let loaderUrl = 'gamelobbyloader.php';
        let factionVersion = ((window as unknown as { factionVersions?: Record<string, number> }).factionVersions || {})[factionRequest];
        if (factionVersion) {
            loaderUrl += '?v=' + encodeURIComponent(factionVersion);
        }

        // Use _doAjaxWithRetry to handle transient 507 errors
        // @ts-expect-error -- legacy passes no attempt argument
        this._doAjaxWithRetry({
            type: 'POST',
            url: loaderUrl,
            dataType: 'json',
            contentType: 'application/json',
            data: JSON.stringify({ faction: String(factionRequest) }),
            timeout: 30000,
            retryCodes: [503, 507], // 400 is fatal, do not retry
            maxAttempts: 3, // Limit retries to prevent piling on load

            success: (data: FactionShipsReply) => {
                if (data.error) {
                    this.errorAjax(null, null, data.error);
                } else {
                    // Try to cache the response for future use
                    const cacheKey = 'fv_ships_' + factionRequest;
                    try {
                        const jsonData = JSON.stringify(data);
                        sessionStorage.setItem(cacheKey, jsonData);
                    } catch (e) {
                        // Quota exceeded - try clearing old faction caches first
                        if ((e as Error).name === 'QuotaExceededError') {
                            try {
                                for (let i = sessionStorage.length - 1; i >= 0; i--) {
                                    const key = sessionStorage.key(i);
                                    if (key && key.startsWith('fv_ships_')) {
                                        sessionStorage.removeItem(key);
                                    }
                                }
                                sessionStorage.setItem(cacheKey, JSON.stringify(data));
                            } catch (e2) {
                                // Still too large - silently skip caching
                            }
                        }
                    }
                    callback(data);
                }
            },

            error: (xhr: JQuery.jqXHR | null, status: string | null, error: string) => {
                // Silently ignore transient errors - user can try again
                const ignoredStatuses = [400, 503, 507]; // 400=bad request (no popup), 503/507=server busy
                if (xhr && ignoredStatuses.includes(xhr.status)) {
                    console.log('Faction load issue (status ' + xhr.status + '), try again');
                    // Don't call errorAjax for transient errors
                } else {
                    this.errorAjax(xhr, status, error);
                }

                if (errorCallback) {
                    errorCallback(xhr, status, error);
                }
            },

            complete: () => {
                this.currentFaction = null;
                this.submitingFaction = false;

                if (this.nextFaction) {
                    const { factionRequest: nextF, callback: nextCb, errorCallback: nextErr } = this.nextFaction;
                    this.nextFaction = null;
                    this._sendRequest(nextF, nextCb, nextErr);
                }
            }
        });
    },




    ajaxWithRetry: function (options: RetryAjaxOptions, attempt = 1) {
        const deferred = window.$.Deferred();

        // Chain execution onto the queue - only the initial request goes through queue
        window.ajaxInterface.requestQueue = window.ajaxInterface.requestQueue.then(() => {
            return new Promise<void>((resolve) => {
                // Call internal method that handles the actual request and retries
                window.ajaxInterface._doAjaxWithRetry(options, attempt)
                    .done(function (this: object) { deferred.resolveWith(this, arguments); })
                    .fail(function (this: object) { deferred.rejectWith(this, arguments); })
                    .always(() => resolve()); // Queue resolved when complete (success or fail)
            });
        });

        return deferred.promise();
    },

    // Internal method - handles the actual AJAX call and retries (bypasses queue)
    _doAjaxWithRetry: function (options: RetryAjaxOptions, attempt: number): JQuery.Promise<unknown> {
        const maxAttempts = options.maxAttempts || 5;
        const baseDelay = 200;
        const deferred = window.$.Deferred();
        let isRetrying = false;

        window.$.ajax({
            ...options,

            success: function (data: unknown, textStatus: JQuery.Ajax.SuccessTextStatus, xhr: JQuery.jqXHR) {
                // ts-client-fixes: try/finally, so a throwing handler still releases the request queue (legacy: every later request waited for good)
                try { if (options.success) options.success(data, textStatus, xhr); } finally { deferred.resolve(data, textStatus, xhr); }
            },

            error: function (xhr: JQuery.jqXHR, textStatus: JQuery.Ajax.ErrorTextStatus, errorThrown: string) {
                // Retry if status matches allowed codes and attempts remain
                const retryCodes = options.retryCodes || [503, 507];

                // Retry if status matches allowed codes, OR is network error (0)
                // Note: Not retrying on 'timeout' for faction loads padding UI with errors
                const isRetryableCode = xhr && retryCodes.includes(xhr.status);
                const isNetworkError = xhr && xhr.status === 0 && textStatus !== 'abort';

                if ((isRetryableCode || isNetworkError) && attempt < maxAttempts) {
                    const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 50;
                    console.warn(`AJAX issue (${textStatus || xhr.status}), retrying in ${Math.round(delay)}ms (attempt ${attempt}/${maxAttempts})`);
                    isRetrying = true;

                    setTimeout(() => {
                        // RECURSION: Call self directly, bypassing the queue
                        window.ajaxInterface._doAjaxWithRetry(options, attempt + 1)
                            .done(function (this: object) { deferred.resolveWith(this, arguments); })
                            .fail(function (this: object) { deferred.rejectWith(this, arguments); });
                    }, delay);
                    return;
                }

                // Final failure - call error handler and release slot
                try { if (options.error) options.error(xhr, textStatus, errorThrown); } finally { deferred.reject(xhr, textStatus, errorThrown); } // ts-client-fixes: as success
            },

            complete: function (xhr: JQuery.jqXHR, status: JQuery.Ajax.TextStatus) {
                // Only call complete when not retrying
                if (!isRetrying && options.complete) {
                    options.complete(xhr, status);
                }
            }
        });

        return deferred.promise();
    },




    /* //Replaced version 25.11.25 - DK
    _sendRequest: function(factionRequest, callback) {
        this.currentFaction = factionRequest;
        this.nextFaction = null;
        this.submiting = true;

        console.log("Requesting faction:", factionRequest);

        fetch('gamelobbyloader.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ faction: String(factionRequest) })
        })
        .then(response => {
            if (!response.ok) throw new Error('Network response was not ok');
            return response.json();
        })
        .then(data => {
            if (data.error) {
                this.errorAjax(null, null, data.error);
            } else {
                callback(data);
            }
        })
        .catch(error => this.errorAjax(null, null, error.message))
        .finally(() => {
            // mark request finished
            this.currentFaction = null;
            this.submiting = false;

            // If user clicked again while busy, run that latest request now
            if (this.nextFaction) {
                const { factionRequest: nextF, callback: nextCb } = this.nextFaction;
                this.nextFaction = null; // clear buffer
                this._sendRequest(nextF, nextCb);
            }
        });
    },

    ajaxWithRetry: function ajaxWithRetry(options, attempt = 1) {
        const maxAttempts = 5;
        const baseDelay = 200;

        const jqXHR = $.ajax({
            ...options,
            error: function(xhr, status, error) {
                if (xhr.status === 507 && attempt <= maxAttempts) {
                    const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 100;
                    console.warn(`507 error, retrying in ${Math.round(delay)}ms (attempt ${attempt})`);
                    setTimeout(() => ajaxInterface.ajaxWithRetry(options, attempt + 1), delay);
                } else if (options.error) {
                    options.error(xhr, status, error);
                }
            }
        });

        return jqXHR; // ⚠ critical
    },
    */

    //New version - DK July 2025
    submitGamedata: function submitGamedata() {
        if (window.ajaxInterface.submiting) return;

        window.ajaxInterface.submiting = true;
        window.ajaxInterface.showBlockingOverlay();

        // ✅ Build the payload using your existing function
        let gd: ReturnType<typeof window.ajaxInterface.construcGamedata>;
        try {
            gd = window.ajaxInterface.construcGamedata();
        } catch (e) { // ts-client-fixes: legacy left the blocking overlay up and `submiting` set for good
            window.ajaxInterface.submiting = false;
            window.ajaxInterface.hideBlockingOverlay();
            // @ts-expect-error -- exception takes a callback as legacy passes it
            (window.confirm as typeof confirm).exception({ error: "Could not send your orders: " + String(e) }, function () { });
            return;
        }

        // ✅ Force ships into a proper JSON string
        if (typeof gd.ships !== 'string') {
            gd.ships = JSON.stringify(gd.ships);
        }

        // ✅ Use JSON to avoid PHP array serialization quirks
        window.ajaxInterface.ajaxWithRetry({
            type: 'POST',
            url: 'gamedata.php',
            contentType: 'application/json; charset=utf-8', // ✅ send JSON body
            dataType: 'json',                               // ✅ expect JSON back
            data: JSON.stringify(gd),                       // ✅ encode full payload
            timeout: 15000,                                 // ✅ prevent long hangs
            success: function (response: ServerReply) {
                window.ajaxInterface.submiting = false;
                window.ajaxInterface.hideBlockingOverlay();

                if (response && response.error) {
                    console.error("Submit failed:", response);
                    window.ajaxInterface.errorAjax(null, null, response.error);
                    //nothing was saved: back to the orders, as they were (only game.php's gamedata has it)
                    if (typeof window.gamedata.returnToOrders === 'function') window.gamedata.returnToOrders();
                } else {
                    window.ajaxInterface.successSubmit(response);
                }
            },
            error: function (xhr: JQuery.jqXHR | null, status: string | null, error: string) {
                window.ajaxInterface.submiting = false;
                window.ajaxInterface.hideBlockingOverlay();
                window.ajaxInterface.errorAjax(xhr, status, error);
            }
        });

        // ✅ Indicate we’re waiting for the server response
        window.gamedata.goToWaiting();
    },

    /* CPU opponent, stage T8 (TACTICAL_AI_PLAN.md 8.2): AUTO-COMPOSE the fleet of an EMPTY CPU slot - gamedata.php's autoCompose
       route, Manager::autoComposeCpuSlot, which builds a plain Fleet Checker clean fleet and commits it as the bot. faction: the
       Store's open faction when a CPU player can field it, else null (the server draws one). done(error): error is null on
       success, else the server's reason. Lobby only.
       ⚠️ No `submiting` guard, on purpose: the creator's own Ready sends this straight after submitGamedata (gamedata.
       autoComposeCpuSlots), and ajaxWithRetry's request queue already runs the two in order - the guard would drop it (or drop it
       behind an in-flight poll). A second press is stopped by the confirm and by the server ("already submitted"). */
    autoComposeCpuFleet: function autoComposeCpuFleet(slotid: GD['selectedSlot'], faction: string | null, done: (error: string | null) => void) {
        window.ajaxInterface.showBlockingOverlay();

        let gd: GamedataPost = { turn: window.gamedata.turn, phase: window.gamedata.gamephase, activeship: window.gamedata.activeship, gameid: window.gamedata.gameid,
            playerid: window.gamedata.thisplayer, slotid: slotid, status: window.gamedata.status, ships: '[]', autoCompose: 1 };
        if (faction) gd.faction = faction;

        window.ajaxInterface.ajaxWithRetry({
            type: 'POST',
            url: 'gamedata.php',
            contentType: 'application/json; charset=utf-8',
            dataType: 'json',
            data: JSON.stringify(gd),
            timeout: 30000,
            success: function (response: ErrorReply | null) {
                window.ajaxInterface.hideBlockingOverlay();
                done((response && response.error) ? String(response.error) : null);
            },
            error: function (xhr: JQuery.jqXHR | null, status: string | null, error: string) {
                window.ajaxInterface.hideBlockingOverlay();
                done(String(error || status || "The server did not answer."));
            }
        });
    },

    /* Pick Random Fleet (plans/RANDOM_FLEET_DESIGN.md): the units FleetComposer would add to the slot's fleet - randomFleet.php,
       read-only (the page buys them itself, gamedata.pickRandomFleet). done(reply, error): error is null on success, else the
       server's reason or the transport's. Lobby only. */
    composeRandomFleet: function composeRandomFleet(req: RandomFleetRequest, done: (reply: RandomFleetReply | null, error: string | null) => void) {
        window.ajaxInterface.showBlockingOverlay();
        window.$.ajax({
            type: 'POST',
            url: 'randomFleet.php',
            contentType: 'application/json; charset=utf-8',
            dataType: 'json',
            data: JSON.stringify(req),
            timeout: 30000,
            success: function (response: RandomFleetReply | null) {
                window.ajaxInterface.hideBlockingOverlay();
                if (!response || response.error) done(null, response && response.error ? String(response.error) : "The server did not answer.");
                else done(response, null);
            },
            error: function (xhr: JQuery.jqXHR, status: string, error: string) {
                window.ajaxInterface.hideBlockingOverlay();
                done(null, String(error || status || "The server did not answer."));
            }
        });
    },

    submitSavedFleet: function submitSavedFleet(fleetname: SavedFleetName, isPublic: boolean, callback?: (response: ServerReply) => void, opts?: SaveFleetOptions) {
        if (window.ajaxInterface.submiting) return;
        window.ajaxInterface.submiting = true;
        // Build the payload using your existing function
        const saveData = window.ajaxInterface.constructSavedShips(fleetname, isPublic, opts);

        // Ensure ships is a JSON string
        if (typeof saveData.ships !== 'string') {
            saveData.ships = JSON.stringify(saveData.ships);
        }

        // Ensure there’s at least one ship
        let shipsArray;
        try {
            shipsArray = JSON.parse(saveData.ships);
        } catch (e) {
            shipsArray = [];
        }

        if (!Array.isArray(shipsArray) || shipsArray.length === 0) {
            window.ajaxInterface.submiting = false;
            (window.confirm as typeof confirm).fleetNotice("You must have at least one unit before saving a fleet.");
            return; // stop execution
        }

        // Send the POST request
        window.ajaxInterface.ajaxWithRetry({
            type: 'POST',
            url: 'saveFleet.php',
            contentType: 'application/json; charset=utf-8',
            dataType: 'json',
            data: JSON.stringify(saveData),
            timeout: 15000,
            success: function (response: ServerReply) {
                window.ajaxInterface.submiting = false;

                if (response && response.error) {
                    console.error("Submit failed:", response);
                    window.ajaxInterface.errorAjax(null, null, response.error);
                } else {
                    window.ajaxInterface.successSubmit(response);

                    // ✅ Call the callback if provided
                    if (typeof callback === 'function') {
                        callback(response);
                    }
                }
            },
            error: function (xhr: JQuery.jqXHR | null, status: string | null, error: string) {
                window.ajaxInterface.submiting = false;
                window.ajaxInterface.errorAjax(xhr, status, error);
            }
        });
    },

    /* Is this unit eligible to be written into a saved fleet?
       Lobby: everything the player owns. game.php ("Save Current Fleet", PREBATTLE_DAMAGE_PLAN
       §7.2): the SURVIVORS only, minus the mid-battle artefacts that make no sense in a fleet
       list - destroyed units, spent mines and Chameleon phantom sheets (which use NEGATIVE ids).

       ⭐ A unit sitting in a HANGAR counts as a survivor (user report 2026-08-23). A docked
       fighter flight and a rail-parked LCV are both `removed` ship rows - off the board, but
       alive, undamaged by being stowed and part of the fleet in every other accounting
       (fleetList.js renders them as "Docked", combat value included). Leaving them out saved a
       carrier without its air wing. isDestroyedByDamage is what makes that possible: plain
       isDestroyed folds `removed` in, so it cannot tell a stowed unit from a dead one. */
    isSaveableFleetShip: function isSaveableFleetShip(ship: Ship) {
        if (!ship) return false;
        if (ship.userid !== window.gamedata.thisplayer) return false;

        /* TERRAIN is scenery, not fleet. Map terrain belongs to userid -5 and is already
           excluded by the ownership test above, but terrain a player placed themselves is
           bought into their own slot and rides their team, so nothing else here catches it -
           an asteroid field would ride along in every saved fleet and be re-bought in the
           next lobby. Excluded on BOTH pages: a fleet list is ships. (user report 2026-08-08) */
        if (window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) return false;

        /* lobby: no battle state to filter on, but a saved fleet is ONE slot's fleet - the
           SELECTED slot. Ownership alone is not enough: the units the creator buys for a CPU
           slot keep userid = thisplayer until that slot is readied (gamedata.isCpuSlot), so an
           ownership-only filter swept the CPU's fleet into the player's own save while the
           points figure counted the selected slot alone (user report 2026-11-21: saved list
           1002 listed at 3143 and reloaded 4766). Same for a player holding two slots.
           No slot selected = the old behaviour, everything they own. */
        if (window.gamedata.gamephase === -2) {
            let slot = window.gamedata.selectedSlot;
            return slot === null || slot === undefined || ship.slot == slot;
        }

        if (ship.id < 0) return false;                                  //Chameleon phantom sheet
        if (window.shipManager.isDestroyedByDamage(ship)) return false;        //dead, or a flight with no survivors
        if (ship.mine && ship.spawned !== -1) return false;             //mine laid during the battle
        if (ship.removed && !window.ajaxInterface.isSaveableDockedShip(ship)) return false;

        return true;
    },

    /* The two docked units a fleet list must NOT re-buy. Reached only for a `removed`
       (in-a-hangar) unit that is otherwise alive - see isSaveableFleetShip.

       1. An auto-filled faction DEFAULT SHUTTLE was never bought: populateInitialHangarUsage
          issues it free on turn 1 of every battle and will do so again in the next one, so
          saving one mints a phantom unit that then arrives twice. (Only the ones that LAUNCHED
          and re-docked are ship rows at all - a shuttle that never left its bay is an anonymous
          hangarUsage entry with no ship row, so it was never a candidate. Armed shuttles are
          real purchases and are NOT in isDefaultShuttleEntry's class list, so they still save.)
       2. A unit whose CARRIER LEFT through a jump vortex went with it. Save Fleet already
          excludes the carrier itself as departed, so its cargo has to go the same way.
       A carrier that was DESTROYED needs no test here: the server either ejects the contents
       (which un-removes them) or kills them with the ship, so they fail the damage test above. */
    isSaveableDockedShip: function isSaveableDockedShip(ship: Ship) {
        if (window.gamedata.isDefaultShuttleEntry(ship)) return false;
        if (window.ajaxInterface.isDepartedWithCarrier(ship)) return false;
        return true;
    },

    /* Did this docked unit leave the battle inside its carrier?
       For a fighter FLIGHT the server answers it on every payload - jumpedWithCarrier, set by
       TacGamedata::markJumpedDockedFlights, which is also what paints the fleet list row
       "Jumped" rather than "Docked".
       An LCV parked on a DockingCollar has no such flag (that walk only follows hangarUsage
       dockedFlightId links, and an LCV rail stores its occupant in `lcvDocked` instead), so its
       rail has to be found. Docking is the ONLY thing that ever sets `removed`, so past the
       flight early-out the caller can only be holding a rail-parked LCV - and a fleet has at
       most a handful, so the walk costs nothing until the viewer actually stows one.
       Own units only, so the own-team hangar-contents mask is never in the way. */
    isDepartedWithCarrier: function isDepartedWithCarrier(ship: Ship) {
        if (ship.jumpedWithCarrier) return true;
        if (ship.flight) return false;   //a docked flight is fully answered by the flag above

        //Ship ids are STRINGS on anything spawned mid-battle (LAST_INSERT_ID), so compare
        //the parsed numbers, never the raw values.
        let lcvId = parseInt(ship.id, 10);

        for (const carrier of Object.values(window.gamedata.ships || [])) {
            if (!carrier || !Array.isArray(carrier.systems)) continue;

            for (let s = 0; s < carrier.systems.length; s++) {
                let rail = carrier.systems[s];
                if (!rail) continue;
                //A rail's one LCV, or one of a Docking Bay's ships (WALKERS_OF_SIGMA_PLAN.md 3.14).
                let aboard = (rail.lcvDocked && parseInt(rail.lcvDocked.shipId, 10) === lcvId)
                    || (rail.isDockingBay && Array.isArray(rail.shipsDocked)
                        && rail.shipsDocked.some(function (e) { return parseInt(e.shipId, 10) === lcvId; }));
                if (!aboard) continue;

                /* The same "has it left through a vortex?" pairing fleetList.js uses: a
                   COMMITTED jump-out counts from the moment it is plotted (the server does not
                   resolve it until the end of the Movement phase), and after that the removal
                   itself is the record. */
                if (window.shipManager.movement.hasCommittedJumpOut(carrier)) return true;
                return Boolean(window.shipManager.isDestroyed(carrier));
            }
        }

        return false;
    },

    /* Collapse the saveable units into the ROWS a fleet list holds.
       Everything is one row per unit, EXCEPT mines in a live game: the lobby buys them in
       bulk (one object carrying bulkBuy = N) and BuyingGamePhase mints N separate ships
       from it, so saving a battle's survivors one row at a time reloaded a fleet of ten
       mines as ten separate units (user report 2026-08-08). Regrouping by class puts them
       back in the shape they were bought in - and each copy's structure damage rides
       along as its ordinal in the `mne` bucket.

       Grouped only in a live game: in the lobby they are ALREADY bulk rows, and merging
       two separate purchases of the same class would silently fuse two lines of the
       player's fleet list into one.

       Returns [{ ship, members }] - `ship` is the representative (the first, whose
       enhancements/ammo/name the row takes), `members` every unit it stands for. */
    groupSaveableShips: function groupSaveableShips(ships: Ship[]) {
        let groups: SaveGroup[] = [];
        let mineGroups: Record<string, SaveGroup> = {};
        let groupMines = window.gamedata && window.gamedata.gamephase !== -2;

        for (let i = 0; i < ships.length; i++) {
            let ship = ships[i] as Ship; // i < length

            if (groupMines && ship.mine) {
                /* Keyed on the reinforcement flag as well as the class (REINFORCEMENTS_PLAN.md
                   §0): the group takes the FIRST member's flag, so merging hyperspace and
                   front-line mines of one class would silently re-flag half of them on reload.
                   A reinforcement mine is a nonsense purchase - it cannot arrive through a
                   vortex it has no drive to open - but nothing forbids it, and "nobody would do
                   that" is not a reason to write a merge that would be wrong if they did. */
                let key = ship.phpclass + '|' + (ship.reinforcement ? 1 : 0);
                if (!mineGroups[key]) {
                    mineGroups[key] = { ship: ship, members: [] };
                    groups.push(mineGroups[key] as SaveGroup); // just set
                }
                (mineGroups[key] as SaveGroup).members.push(ship); // set just above
                continue;
            }

            groups.push({ ship: ship, members: [ship] });
        }

        return groups;
    },

    /* ⭐ What a fleet COSTS, as one number - the figure written to tac_saved_list.points,
       which is both what the saved-fleet dropdown shows and what the affordability check
       on load compares against.

       Mines are not priced like other units: a fleet carrying any pays a flat 100pt
       premium to lay a minefield at all, plus 10% for every mine CLASS beyond the first.
       This function is the third statement of that rule, and the three must agree -
       gamedata.fleetCost() (the lobby's live buy-panel total) and fleetList.js (a live
       game's fleet list) are the other two. Saving used to sum bare pointCosts, so a
       mined fleet always listed for less than it actually cost to buy.

       A BULK row (mines, and OSATs since 2026-08-10) is N units at pointCost each. Keyed
       off bulkBuy alone rather than .mine: in a live game every ship reports 1 (the class
       default, never persisted), and its mines are already separate ships. */
    fleetPointsTotal: function fleetPointsTotal(ships: Ship[]) {
        let points = 0;
        let minePoints = 0;
        let mineClasses: Ship['mineType'][] = [];

        for (let i = 0; i < ships.length; i++) {
            let lship = ships[i] as Ship; // i < length
            let cost = lship.pointCost * (parseInt(lship.bulkBuy, 10) || 1);

            if (lship.mine) {
                minePoints += cost;
                if (mineClasses.indexOf(lship.mineType) === -1) mineClasses.push(lship.mineType);
            } else {
                points += cost;
            }
        }

        if (minePoints > 0) {
            points += Math.round((100 + minePoints) * (1 + ((mineClasses.length - 1) * 0.10)));
        }

        return points;
    },

    /* opts (all optional):
         includeTransient : also save one-turn / self-expiring criticals (game.php's
                            "save temporary critical effects" checkbox, off by default).
       An options object rather than a positional flag, matching loadSavedFleet, so a
       future third choice does not re-sign this at every call site. */
    /* The craft a flight's rack missiles are paid for: in the lobby, where a flight is one blueprint craft loaded for all, every craft
       but those with a Ramming Prow (lobbyEnhancements.ordnanceCraft - BuyingGamePhase gives those none). game.php has no
       lobbyEnhancements, and there each craft's racks hold what they hold, so the size is as it was. */
    missileCraft: function missileCraft(ship: Ship, size: number) {
        return window.lobbyEnhancements ? window.lobbyEnhancements.ordnanceCraft(size, window.lobbyEnhancements.prowCount(ship)) : size;
    },

    constructSavedShips: function constructSavedShips(fleetname: SavedFleetName, isPublic: boolean, opts?: SaveFleetOptions) {

        let saveships: ShipRowPost[] = Array();
        let saveable: Ship[] = [];

        /* ONE pass, one isSaveableFleetShip call per ship: it is the filter for BOTH the
           units written and the points figure - the SAME set, so the dropdown's points can
           never disagree with what loads. (They used to be two filters: points by selected
           slot, units by owner - see isSaveableFleetShip for the lobby's slot rule.) On
           game.php it walks every system of every ship (shipManager.isDestroyed).
           Base pointCost only: damage is not a discount (D2). */
        for (const lship of Object.values(window.gamedata.ships || [])) {
            if (!window.ajaxInterface.isSaveableFleetShip(lship)) continue;
            saveable.push(lship);
        }

        //Costed in one go rather than per ship: the mine premium is a FLEET-level figure.
        let points = window.ajaxInterface.fleetPointsTotal(saveable);

        let groups = window.ajaxInterface.groupSaveableShips(saveable);
        for (let g = 0; g < groups.length; g++) {
            let ship = (groups[g] as SaveGroup).ship; // g < length
            let members = (groups[g] as SaveGroup).members; // g < length
            let newShip = {
                'phpclass': ship.phpclass,
                'userid': ship.userid,
                'team': ship.team,
                'id': ship.id,
                'name': ship.name,
                /* ⚠️ NOT rounded. Not every enhancement is priced in whole points - MINE_DMG
                   is 0.5 per level - while every figure that PRICES a fleet (fleetPointsTotal,
                   gamedata.fleetCost) sums the real per-unit cost. Rounding here, and only
                   here, is what made saved list #96 list at 2949 and reload at 2952: seven
                   mines each quietly gained half a point and the mine premium multiplied the
                   gap. Both enhvalue columns are DECIMAL so the fraction survives the round
                   trip - see db/fractionalEnhancementValue.sql. */
                'pointCostEnh': ship.pointCostEnh,
                'pointCostEnh2': ship.pointCostEnh2
            } as ShipRowPost; // systems is set just below
            if (ship.variantVersionId) newShip.variantVersionId = ship.variantVersionId; //a ship variant (model/shipVariants.ts): a purchase or saved fleet names its version; the server checks it, and in a running game takes it from the game

            if (ship.bulkBuy !== undefined) newShip.bulkBuy = ship.bulkBuy;
            //the player's customization of its look (lobbyAppearance.ts): sent on Ready / saved with the fleet; the server checks it
            if (ship.customization) newShip.customization = ship.customization;
            //A regrouped set of live mines is bought back as one bulk of that many.
            if (members.length > 1) newShip.bulkBuy = members.length;

            /* REINFORCEMENTS_PLAN.md §0 - A SAVED FLEET REMEMBERS WHICH UNITS WERE BOUGHT AS
               REINFORCEMENTS (user request 2026-08-28, reversing the original ruling that it
               would not). Only the purchase-time flag: arrivalTurn/arrivalVia are in-play state
               and are not saved, so a reloaded reinforcement is back in hyperspace exactly as a
               freshly bought one would be.
               Emitted only when TRUE, the same convention the buy POST uses below, so an
               ordinary fleet's saved payload is byte-identical to before - and an older client
               that sends nothing simply saves everything front-line. */
            if (ship.reinforcement) newShip.reinforcement = true;

            newShip.systems = Array() as unknown as SystemRowsPost; // TYPE-ODDITY: an Array() used as a map (see SystemRowsPost)

            if (ship.userid === window.gamedata.thisplayer) {

                let systems: SystemRowsPost = Array() as unknown as SystemRowsPost; // TYPE-ODDITY: an Array() used as a map (see SystemRowsPost)
                //Saving OUT of a live game records the SURVIVING flight size (D8): a lost
                //fighter is expressed by a smaller flight, not by a wreck riding along. In
                //the lobby every fighter is alive, so the two agree.
                let saveFlightSize = !ship.flight ? 0
                    : ((window.battleDamage && window.gamedata.gamephase !== -2)
                        ? window.battleDamage.survivingFlightSize(ship)
                        : ship.flightSize);

                for (let a in ship.systems) {
                    let system = (ship.systems as PhpMap<ShipSystem>)[a] as ShipSystem; // a for...in key

                    if (ship.flight) {

                        let fighterSystems: SystemRowsPost = Array() as unknown as SystemRowsPost; // TYPE-ODDITY: an Array() used as a map (see SystemRowsPost)

                        for (let c in system.systems) {
                            let fightersystem = (system.systems as PhpMap<ShipSystem>)[c] as ShipSystem; // c a for...in key
                            let ammoArray: AmmoPost = Array() as unknown as AmmoPost; // TYPE-ODDITY: an Array() used as a map (see AmmoPost)

                            if (fightersystem.missileArray != null) {
                                for (let index in fightersystem.missileArray) {
                                    let amount = fightersystem.missileArray[index].amount;
                                    ammoArray[index] = amount;
                                    newShip.pointCostEnh2 += fightersystem.missileArray[index].cost * amount * window.ajaxInterface.missileCraft(ship, saveFlightSize);
                                }
                            }

                            //fightersystem.doIndividualNotesTransfer();
                            fighterSystems[c] = { 'id': fightersystem.id, 'fireOrders': fightersystem.fireOrders, 'ammo': ammoArray, "individualNotesTransfer": fightersystem.individualNotesTransfer };
                        }
                        //system.doIndividualNotesTransfer();
                        systems[a] = { 'id': system.id, 'systems': fighterSystems, "individualNotesTransfer": system.individualNotesTransfer };
                    } else {
                        let ammoArray: AmmoPost = Array() as unknown as AmmoPost; // TYPE-ODDITY: an Array() used as a map (see AmmoPost)
                        let fires: FireOrder[] = Array();
                        systems[a] = { 'id': system.id, 'power': system.power, 'fireOrders': fires };

                        if (system.missileArray != null) {
                            for (let index in system.missileArray) {
                                let amount = system.missileArray[index].amount;
                                ammoArray[index] = amount;
                                newShip.pointCostEnh2 += system.missileArray[index].cost * amount;
                            }
                        }
                        //system.doIndividualNotesTransfer();
                        systems[a] = { 'id': system.id, 'power': system.power, 'fireOrders': fires, 'ammo': ammoArray, "individualNotesTransfer": system.individualNotesTransfer };
                    }
                }

                newShip.systems = systems;

                if (ship.flight) {
                    newShip.flightSize = saveFlightSize;
                }

                //unit enhancements
                newShip.enhancementOptions = ship.enhancementOptions;

                /* Battle damage & criticals (PREBATTLE_DAMAGE_PLAN.md §6 / §7.2). In the
                   lobby this is the payload the player authored; in a live game it is
                   summariseShip's collapse of the battle so far - and for a flight its
                   ordinals are numbered over the survivors, matching flightSize above. */
                if (window.battleDamage) {
                    let damagePayload = (window.gamedata.gamephase === -2)
                        ? ship.preBattleDamage
                        : window.ajaxInterface.summariseGroup(members, opts);
                    if (!window.battleDamage.isEmpty(damagePayload)) {
                        newShip.preBattleDamage = damagePayload;
                    }
                }

                /* Per-system enhancements (§5.3), same rules as the buy POST: sent when there is
                   anything to send, re-validated and RE-PRICED server-side on load (§4.7.1), and
                   the offer list is never sent at all. */
                if (window.systemEnhancements && window.systemEnhancements.count(ship) > 0) {
                    newShip.systemEnhancements = ship.systemEnhancements;
                }

                saveships.push(newShip);
            }
        }

        let saveData: SavedFleetPost = {
            name: fleetname,
            userid: window.gamedata.thisplayer,
            points: points,
            isPublic: isPublic,
            ships: saveships,
        };

        return saveData;
    },

    /* The wire-format payload for one ROW of the fleet list. A single unit is just
       summariseShip; a REGROUPED set of live mines has each copy's structure damage
       renumbered as its ordinal in the bulk, matching how BuyingGamePhase writes the
       rows back out (one tac_ship per ordinal). */
    summariseGroup: function summariseGroup(members?: Ship[], opts?: SaveFleetOptions) {
        if (!members || members.length === 0) return {};
        if (members.length === 1) return window.battleDamage.summariseShip(members[0] as Ship, opts); // length checked

        let mne: PreBattleBucket = {};
        for (let i = 0; i < members.length; i++) {
            let payload = window.battleDamage.summariseShip(members[i] as Ship, opts); // i < length
            //summariseShip gives a live mine its damage as ordinal 1 of a bulk of one.
            let entry = payload && payload.mne && payload.mne['1'];
            if (entry && entry.d) mne[String(i + 1)] = { d: entry.d };
        }

        return Object.keys(mne).length ? { mne: mne } : {};
    },

    getSavedFleets: function getSavedFleets(callback: (fleets: SavedFleetRow[]) => void) {
        if (window.ajaxInterface.submiting) return;
        window.ajaxInterface.submiting = true;

        window.ajaxInterface.ajaxWithRetry({
            type: 'GET',
            url: 'getSavedFleets.php',
            dataType: 'json',
            cache: false,
            timeout: 15000
        })
            .done(function (response: SavedFleetsReply | null) {
                window.ajaxInterface.submiting = false;
                if (!response || !response.fleets) return callback([]);

                callback(response.fleets);
            })
            .fail(function (xhr: JQuery.jqXHR, textStatus: JQuery.Ajax.ErrorTextStatus, errorThrown: string) {
                window.ajaxInterface.submiting = false;
                console.error("Failed to load fleets:", errorThrown || textStatus);
                callback([]);
            });
    },

    /* opts (all optional) - an OBJECT, not positional booleans, so a future third kind of
       saved state does not re-sign the function at every call site:
         includeDamage    : load the fleet's saved battle damage      (default true)
         includeCriticals : load the fleet's saved critical effects   (default true)
       Legacy shape loadSavedFleet(listId, callback) still works. */
    loadSavedFleet: function loadSavedFleet(listId: number, opts?: LoadFleetOptions | LoadFleetCallback, callback?: LoadFleetCallback) {
        if (typeof opts === 'function') { callback = opts; opts = {}; }
        opts = opts || {};

        if (window.ajaxInterface.submiting) return;
        window.ajaxInterface.submiting = true;

        let body: { listid: number } & LoadFleetOptions = { listid: listId };
        if (opts.includeDamage !== undefined) body.includeDamage = Boolean(opts.includeDamage);
        if (opts.includeCriticals !== undefined) body.includeCriticals = Boolean(opts.includeCriticals);

        window.ajaxInterface.ajaxWithRetry({
            type: 'POST', // POST to match PHP JSON reading
            url: 'loadSavedFleet.php',
            contentType: 'application/json; charset=utf-8',
            data: JSON.stringify(body),
            dataType: 'json',
            cache: false,
            timeout: 15000
        })
            .done(function (response: LoadFleetReply | null) {
                window.ajaxInterface.submiting = false;
                if (!response || !response.ships) return (callback as LoadFleetCallback)([] as unknown as LoadFleetReply); // every caller passes one
                (callback as LoadFleetCallback)(response);
            })
            .fail(function (xhr: JQuery.jqXHR, textStatus: JQuery.Ajax.ErrorTextStatus, errorThrown: string) {
                window.ajaxInterface.submiting = false;
                console.error("Failed to load fleet:", textStatus, errorThrown);
                (callback as LoadFleetCallback)([] as unknown as LoadFleetReply);
            });
    },


    /* Per-system critical CATALOGUE + cascade traits for one ship class, for the lobby's
       pre-battle damage editor (PREBATTLE_DAMAGE_PLAN.md §11.2).

       Deliberately NOT routed through ajaxInterface.submiting: that flag serialises the
       page's ONE user-initiated request at a time, and this is a background lookup that
       fires while a menu opens - sharing the flag would make a catalogue fetch swallow a
       fleet load, or vice versa. battleDamage.loadCatalogue does its own de-duplication
       per ship class. The callback always fires, with {success:false} on failure, so the
       caller can cache the miss and stop asking. */
    getSystemCriticals: function getSystemCriticals(phpclass: string, flightSize: number | undefined, callback: (response: CritCatalogue) => void) {
        window.ajaxInterface.ajaxWithRetry({
            type: 'POST',
            url: 'systemCriticals.php',
            contentType: 'application/json; charset=utf-8',
            data: JSON.stringify({ phpclass: phpclass, flightSize: flightSize || 1 }),
            dataType: 'json',
            cache: false,
            timeout: 15000
        })
            .done(function (response: CritCatalogue | null) {
                callback(response || { success: false });
            })
            .fail(function (xhr: JQuery.jqXHR, textStatus: JQuery.Ajax.ErrorTextStatus, errorThrown: string) {
                console.error("Failed to load system criticals:", textStatus, errorThrown);
                callback({ success: false });
            });
    },

    changeFleetPublic: function changeFleetPublic(id: number, callback?: (response: FleetPublicReply) => void) {
        if (window.ajaxInterface.submiting) return;
        window.ajaxInterface.submiting = true;
        // Send the POST request
        window.ajaxInterface.ajaxWithRetry({
            type: 'POST',
            url: 'changeAvailabilityFleet.php',
            contentType: 'application/json; charset=utf-8',
            dataType: 'json',
            data: JSON.stringify({ id: id }),
            timeout: 15000,
            success: function (response: FleetPublicReply) {
                window.ajaxInterface.submiting = false;

                if (response && response.error) {
                    console.error("Submit failed:", response);
                    window.ajaxInterface.errorAjax(null, null, response.error);
                }

                // ✅ Call the callback if provided
                if (typeof callback === 'function') {
                    callback(response);
                }
            },
            error: function (xhr: JQuery.jqXHR | null, status: string | null, error: string) {
                window.ajaxInterface.submiting = false;
                window.ajaxInterface.errorAjax(xhr, status, error);
            }
        });
    },


    deleteSavedFleet: function deleteSavedFleet(id: number, callback?: (response: ServerReply) => void) {
        if (window.ajaxInterface.submiting) return;
        window.ajaxInterface.submiting = true;
        // Send the POST request
        window.ajaxInterface.ajaxWithRetry({
            type: 'POST',
            url: 'deleteSavedFleet.php',
            contentType: 'application/json; charset=utf-8',
            dataType: 'json',
            data: JSON.stringify({ id: id }),
            timeout: 15000,
            success: function (response: ServerReply) {
                window.ajaxInterface.submiting = false;

                if (response && response.error) {
                    console.error("Submit failed:", response);
                    window.ajaxInterface.errorAjax(null, null, response.error);
                } else {
                    window.ajaxInterface.successSubmit(response);

                    // ✅ Call the callback if provided
                    if (typeof callback === 'function') {
                        callback(response);
                    }
                }
            },
            error: function (xhr: JQuery.jqXHR | null, status: string | null, error: string) {
                window.ajaxInterface.submiting = false;
                window.ajaxInterface.errorAjax(xhr, status, error);
            }
        });
    },


    //New version for PHP8
    submitSlotAction: function submitSlotAction(action: string, slotid: GD['selectedSlot'], callback?: (response: ServerReply) => void) {
        if (window.ajaxInterface.submiting) return;
        window.ajaxInterface.submiting = true;
        window.ajaxInterface.showBlockingOverlay();

        window.ajaxInterface.ajaxWithRetry({
            type: 'POST',
            url: 'slot.php',
            dataType: 'json',
            contentType: 'application/json',
            data: JSON.stringify({
                action: action,
                gameid: window.gamedata.gameid,
                slotid: slotid
            }),
            timeout: 15000, // ✅ prevent hanging requests
        })
            .done(function (response: ServerReply, textStatus: JQuery.Ajax.SuccessTextStatus, xhr: JQuery.jqXHR) {
                window.ajaxInterface.submiting = false;
                window.ajaxInterface.hideBlockingOverlay();

                // ✅ Handle HTTP-level errors first
                if (xhr.status !== 200) {
                    console.error(`Slot action failed [${xhr.status}]`);
                    window.ajaxInterface.errorAjax(xhr, textStatus, response?.error || "Server error");
                    return;
                }

                // ✅ Handle application-level errors - slot.php's own refusals are written for the
                // player (a private game's slot before its password), so show them as they are.
                if (response && response.error) {
                    console.warn("Slot action error:", response.error);
                    (window.confirm as typeof confirm).error(window.$("<div>").text(String(response.error)).html(), function () { });
                    return;
                }

                // ✅ Normal success
                window.ajaxInterface.successSubmit(response);
                if (typeof callback === "function") callback(response);
            })
            .fail(function (xhr: JQuery.jqXHR, textStatus: JQuery.Ajax.ErrorTextStatus, errorThrown: string) {
                window.ajaxInterface.submiting = false;
                window.ajaxInterface.hideBlockingOverlay();
                let message = errorThrown || textStatus || "Unknown network error";
                console.error("Slot action AJAX fail:", message, xhr.responseText);
                window.ajaxInterface.errorAjax(xhr, textStatus, message);
            });
    },



    construcGamedata: function construcGamedata() {

        let tidyships: ShipRowPost[] = Array();

        for (const ship of Object.values(window.gamedata.ships || [])) {
            let newShip = {
                'phpclass': ship.phpclass,
                'userid': ship.userid,
                'team': ship.team,
                'slot': ship.slot,
                'id': ship.id,
                'name': ship.name,
                /* ⚠️ NOT rounded. Not every enhancement is priced in whole points - MINE_DMG
                   is 0.5 per level - while every figure that PRICES a fleet (fleetPointsTotal,
                   gamedata.fleetCost) sums the real per-unit cost. Rounding here, and only
                   here, is what made saved list #96 list at 2949 and reload at 2952: seven
                   mines each quietly gained half a point and the mine premium multiplied the
                   gap. Both enhvalue columns are DECIMAL so the fraction survives the round
                   trip - see db/fractionalEnhancementValue.sql. */
                'pointCostEnh': ship.pointCostEnh,
                'pointCostEnh2': ship.pointCostEnh2
            } as ShipRowPost; // systems is set just below
            if (ship.variantVersionId) newShip.variantVersionId = ship.variantVersionId; //a ship variant (model/shipVariants.ts): a purchase or saved fleet names its version; the server checks it, and in a running game takes it from the game

            if (ship.bulkBuy !== undefined) newShip.bulkBuy = ship.bulkBuy;
            //the player's customization of its look (lobbyAppearance.ts): sent on Ready / saved with the fleet; the server checks it
            if (ship.customization) newShip.customization = ship.customization;

            newShip.movement = Array();
            newShip.EW = Array();
            newShip.systems = Array() as unknown as SystemRowsPost; // TYPE-ODDITY: an Array() used as a map (see SystemRowsPost)

            if (ship.userid === window.gamedata.thisplayer) {
                if (!(Object.keys(ship.attached).length !== 0 && !ship.detached)) {
                    /* Ascending + push, NOT descending + assign-at-source-index. Writing
                       each kept move back at its ORIGINAL index left a hole wherever a
                       previous-turn move was skipped, so JSON.stringify emitted leading
                       nulls and getShipsFromJSON turned each one into a junk MovementOrder
                       (id -1, type null, turn 0, hex 0,0). submitMovement drops those on its
                       turn check so the DB stayed clean, but MovementGamePhase's
                       "$activeShip->movement = $ship->movement" copies them onto the
                       authoritative ship - so the submit RESPONSE carried them and
                       consumeMovement read defaultPosition off a phantom move at hex (0,0).
                       Ascending order is required, not incidental: submitMovement inserts in
                       array order and the resulting row ids are what orders replay. */
                    for (const move of getMoves(ship)) {
                        if (move.turn == window.gamedata.turn) {
                            newShip.movement.push(move);
                        }
                    }
                }

                //Same index-assign defect as the movement loop above. Benign today (submitEW
                //skips entries whose turn isn't the current one, and validateEW is a no-op
                //stub), but it padded the payload with the same nulls.
                for (const ew of ship.EW) {
                    if (ew.turn == window.gamedata.turn) {
                        newShip.EW.push(ew);
                    }
                }

                let systems: SystemRowsPost = Array() as unknown as SystemRowsPost; // TYPE-ODDITY: an Array() used as a map (see SystemRowsPost)

                for (let a in ship.systems) {
                    let system = getSystemAt(ship, a);

                    if (ship.flight) {

                        let fighterSystems: SystemRowsPost = Array() as unknown as SystemRowsPost; // TYPE-ODDITY: an Array() used as a map (see SystemRowsPost)

                        for (let c in system.systems) {
                            let fightersystem = getSystemAt(system, c);
                            let ammoArray: AmmoPost = Array() as unknown as AmmoPost; // TYPE-ODDITY: an Array() used as a map (see AmmoPost)

                            //Some fighter systems CAN be boosted now
                            for (const [d, power] of entriesNewestFirst(fightersystem.power)) {
                                if (power.turn < window.gamedata.turn) {
                                    fightersystem.power.splice(d, 1);
                                }
                            }

                            for (const [b, fire] of entriesNewestFirst(fightersystem.fireOrders)) {
                                if (fire.turn < window.gamedata.turn) {
                                    fightersystem.fireOrders.splice(b, 1);
                                }
                            }

                            if (fightersystem.missileArray != null) {
                                for (let index in fightersystem.missileArray) {
                                    let amount = fightersystem.missileArray[index].amount;
                                    ammoArray[index] = amount;
                                    newShip.pointCostEnh2 += fightersystem.missileArray[index].cost * amount * window.ajaxInterface.missileCraft(ship, ship.flightSize);
                                }
                            }

                            //changed to accomodate new variable for individual data transfer to server - in a generic way
                            //fighterSystems[c] = { 'id': fightersystem.id, 'fireOrders': fightersystem.fireOrders, 'ammo': ammoArray };
                            fightersystem.doIndividualNotesTransfer();
                            fighterSystems[c] = { 'id': fightersystem.id, 'fireOrders': fightersystem.fireOrders, 'ammo': ammoArray, "individualNotesTransfer": fightersystem.individualNotesTransfer, 'power': fightersystem.power, };
                        }
                        //changed to accomodate new variable for individual data transfer to server - in a generic way
                        //systems[a] = { 'id': system.id, 'systems': fighterSystems };
                        system.doIndividualNotesTransfer();
                        systems[a] = { 'id': system.id, 'systems': fighterSystems, "individualNotesTransfer": system.individualNotesTransfer };
                    } else {
                        let fires: FireOrder[] = Array();
                        let ammoArray: AmmoPost = Array() as unknown as AmmoPost; // TYPE-ODDITY: an Array() used as a map (see AmmoPost)

                        for (const [b, fire] of entriesNewestFirst(system.fireOrders)) {
                            if (fire.turn < window.gamedata.turn) {
                                system.fireOrders.splice(b, 1);
                            }
                        }
                        fires = system.fireOrders;

                        for (const [b, power] of entriesNewestFirst(system.power)) {
                            if (power.turn < window.gamedata.turn) {
                                system.power.splice(b, 1);
                            }
                        }

                        systems[a] = { 'id': system.id, 'power': system.power, 'fireOrders': fires };
                        // }

                        if (system.missileArray != null) {
                            for (let index in system.missileArray) {
                                let amount = system.missileArray[index].amount;
                                ammoArray[index] = amount;
                                newShip.pointCostEnh2 += system.missileArray[index].cost * amount;
                            }
                        }
                        //changed to accomodate new variable for individual data transfer to server - in a generic way
                        //systems[a] = { 'id': system.id, 'power': system.power, 'fireOrders': fires, 'ammo': ammoArray };
                        system.doIndividualNotesTransfer();
                        systems[a] = { 'id': system.id, 'power': system.power, 'fireOrders': fires, 'ammo': ammoArray, "individualNotesTransfer": system.individualNotesTransfer };
                    }
                }

                newShip.systems = systems;

                if (ship.flight) {
                    newShip.flightSize = ship.flightSize;
                }

                //unit enhancements
                newShip.enhancementOptions = ship.enhancementOptions;

                //officers ordered to another post this turn (OFFICERS_PLAN.md Stage 10) - a claim the server checks;
                //read only in Initial Orders, and sent only by a ship that has one
                if (window.officers) {
                    let officerTransfers = window.officers.transferClaims(ship);
                    if (officerTransfers.length > 0) newShip.officerTransfers = officerTransfers;
                }

                //an Expert Analyst's scan this turn (OFFICERS_PLAN.md Stage 35) - a claim the server checks; read only in Initial Orders,
                //and sent only while it is still allowed (officers.analystClaim drops one whose OEW was taken off)
                if (window.officers && !ship.flight) {
                    let analystClaim = window.officers.analystClaim(ship);
                    if (analystClaim) newShip.analystScan = analystClaim;
                }

                //an Expert Electrician's split of this turn's shunted power (OFFICERS_PLAN.md Stage 36) - a claim the server checks, putting down at
                //random what is left unplaced; read only in Initial Orders, and sent only while his flight has points
                if (window.officers && ship.flight && window.gamedata.gamephase == 1) {
                    let shuntClaim = window.officers.shuntClaim(ship);
                    if (shuntClaim) newShip.electricianShunt = shuntClaim;
                }

                //a flight's fighter mission pick (FIGHTER_MISSIONS_PLAN.md §3.7) - a claim the server checks; read only
                //in Initial Orders, and sent only when it differs from the mission already selected
                if (ship.flight && window.fighterMissions) {
                    let missionClaim = window.fighterMissions.claim(ship);
                    if (missionClaim) newShip.fighterMission = missionClaim;
                }

                //Pre-battle damage (PREBATTLE_DAMAGE_PLAN.md §6). Read ONLY by
                //BuyingGamePhase::process, so this is inert in every other phase.
                //preBattleAvailable is deliberately NOT sent: it records what a saved fleet
                //HAD on offer, not what the player chose to load, and must never be written.
                if (window.battleDamage && !window.battleDamage.isEmpty(ship.preBattleDamage)) {
                    newShip.preBattleDamage = ship.preBattleDamage;
                }

                /* Per-system enhancements (WEAPON_ENHANCEMENTS_PLAN.md §5.3). Read ONLY by
                   BuyingGamePhase::process, and re-derived there against a freshly built ship -
                   the prices in these rows are a claim, not an authority (D4).
                   systemEnhancementOffers is deliberately NEVER sent: it is blueprint data the
                   server regenerates, and it is by far the bigger of the two arrays. */
                if (window.systemEnhancements && window.systemEnhancements.count(ship) > 0) {
                    newShip.systemEnhancements = ship.systemEnhancements;
                }

                /* THE MANIFEST (REINFORCEMENTS_PLAN.md §3.5, Stage 4). arrivalVia names the OPENER
                   unit whose jump point exit this unit is riding through - never the vortex,
                   which does not exist yet and for a gate may never exist at all.

                   ⚠️ THIS IS THE ONLY ONE OF THE THREE REINFORCEMENT FIELDS THE CLIENT MAY SEND.
                   `reinforcement` rides the lobby POST alone (and lands in a separate claim
                   property server-side); `arrivalTurn` is written by the server's end-of-turn
                   deviation sweep and NEVER appears in a POST whitelist - a client that could set
                   it could bring its own fleet in a turn early, wherever it liked.

                   Sent only when set, so every other unit's payload is byte-identical to before;
                   InitialOrdersGamePhase::process re-validates it against the server-side ships and
                   writes NULL for anything it does not believe. */
                if (ship.arrivalVia !== null && ship.arrivalVia !== undefined) {
                    newShip.arrivalVia = ship.arrivalVia;

                    /* HYPERSPACE_IMPROVEMENTS_PLAN.md STAGE H6a/H6b - how it comes out: the speed, and
                       the carrier it starts inside (ReinforcementEntry's Jump Manifest). Claims, like the
                       berth itself: InitialOrdersGamePhase::persistManifest clamps the one and re-fits
                       the other. Sent only when the manifest set them, so a berth the dialog never
                       touched keeps whatever order the server already holds. */
                    if (ship.arrivalSpeed !== null && ship.arrivalSpeed !== undefined) {
                        newShip.arrivalSpeed = ship.arrivalSpeed;
                        if (ship.arrivalHangar !== null && ship.arrivalHangar !== undefined) {
                            newShip.arrivalHangar = ship.arrivalHangar;
                        }
                    }
                }

                /* Reinforcements (REINFORCEMENTS_PLAN.md §4 Stage 1). Read ONLY by
                   BuyingGamePhase::process, which checks the game rule before believing it, so
                   this is inert in every other phase - the same contract the two fields above have.
                   Emitted only when TRUE, so every non-reinforcement payload in the game stays
                   byte-identical to before.
                   Inside the ownership gate on purpose: that makes it structurally impossible to
                   attach the flag to a unit you do not own, which is the same guarantee the jump
                   gate branch below depends on. */
                if (ship.reinforcement) newShip.reinforcement = true;

                tidyships.push(newShip);
            } else {
                /* ⭐ JUMP_GATES_PLAN.md section 3.1 fact 2 - THE ONE UNIT A PLAYER MAY ORDER
                   WITHOUT OWNING IT, and this `else` is half of what makes that possible.

                   Everything above is gated on `ship.userid === gamedata.thisplayer`, so a unit
                   you do not own is not in the POST AT ALL - not its systems, not an empty shell.
                   That, and not isMyShip, was the real structural blocker on fixed jump gates: a
                   gate belongs to whoever bought it (often the enemy) and ANY player may signal it.

                   ⚠️ SEND THE GATE AND ITS SIGNAL ORDER AND NOTHING ELSE. No movement, no EW, no
                   power, no ammo, no enhancements, no pre-battle damage - the arrays built above
                   stay empty. The server ignores all of those for a gate anyway (its power and EW
                   loops keep their own userid guard), and sending them would be an invitation to
                   trust them later. The systems array carries exactly one entry: the Jump Engine,
                   with this turn's signal order on it.

                   The server half is InitialOrdersGamePhase::process, which lets a POSTed gate
                   through its fire-order loop and passes only that engine's orders to
                   Firing::validateFireOrders. Neither half is any use without the other. */
                let gateOrders = window.ajaxInterface.getGateSignalOrders(ship);
                if (gateOrders) {
                    /* AN OBJECT, not the Array() the owner path builds, and the key matters:
                       Manager::getShipsFromJSON resolves each entry with
                       $ship->getSystemById($i) where $i is the KEY - and getSystemById indexes
                       straight into $ship->systems, so a system's "id" IS its position in the
                       construction order. Writing systems[4] into an Array would stringify as
                       [null,null,null,null,{...}] and post four dead entries; an object posts
                       exactly the one system. (PHP coerces the numeric string key back to an int
                       on array access, so getSystemById("4") finds system 4.) */
                    newShip.systems = {};
                    newShip.systems[gateOrders.systemId] = {
                        'id': gateOrders.systemId,
                        'power': Array(),
                        'fireOrders': gateOrders.fireOrders
                    };
                    tidyships.push(newShip);
                }
            }
        }

        let gd: GamedataPost = {
            turn: window.gamedata.turn,
            phase: window.gamedata.gamephase,
            activeship: window.gamedata.activeship,
            gameid: window.gamedata.gameid,
            playerid: window.gamedata.thisplayer,
            slotid: window.gamedata.selectedSlot,
            status: window.gamedata.status,
            ships: JSON.stringify(tidyships)
        };

        //CPU opponent (lobby only - game.php's gamedata has no isCpuSlot): the creator is readying a
        //CPU player's fleet, which gamedata.php commits as the bot (Manager::submitFleetForCpuSlot).
        if (typeof window.gamedata.isCpuSlot === 'function' && window.playerManager
            && window.gamedata.isCpuSlot(window.playerManager.getSlotById(window.gamedata.selectedSlot))) {
            gd.cpuSlot = 1;
        }

        return gd;
    },

    /* JUMP_GATES_PLAN.md Stage 2 - THIS TURN'S GATE SIGNAL ORDERS ON $ship, or null.
       Returns { systemId, fireOrders }; null means this unit contributes nothing to the POST and
       the caller must not add it, so an unowned unit with no claim on it is dropped exactly as it
       is today.

       FOUR CONDITIONS, all of them narrow on purpose:
         1. Initial Orders (phase 1). A signal is declared there and nowhere else.
         2. The unit is a JumpgateCapital. Nothing else in the game gets this exemption.
         3. It carries a Jump Engine. (Keyed on system NAME - markGate() deliberately leaves
            $name 'jumpEngine' so the client class is reused, and the client tells a gate engine
            from a ship engine by the SHIP, never by the system.)
         4. That engine holds at least one order for THIS turn in firing mode 1-4 (the programmed
            open duration). Modes 5-7 have no meaning on a gate and are refused server-side too.

       ⭐ EVERY SUCH ORDER IS ONE THIS CLIENT JUST CREATED, and that is a property of the payload
       rather than an assumption: TacGamedata::hideSystemFireOrders strips EVERY current-turn
       ballistic order from EVERY phase-1 payload, its author's included, so a committed signal
       never comes back down the wire while Initial Orders are open. There is therefore no
       already-submitted order here to re-send and duplicate.

       The order's targetid is the claiming player's nearest qualifying unit - a HINT.
       Firing::validateVortexDeclaration re-derives it from $gamedata->forPlayer and overwrites it,
       so nothing here is trusted (plan section 3.3 and trap 4). */
    getGateSignalOrders: function getGateSignalOrders(ship: Ship) {
        if (window.gamedata.gamephase !== 1) return null;
        if (!window.gamedata.isJumpGate(ship)) return null;
        if (!ship.systems) return null;

        for (const system of valuesOf(ship.systems)) {
            if (!system || system.name !== 'jumpEngine') continue;
            if (!Array.isArray(system.fireOrders)) continue;

            let orders: FireOrder[] = Array();
            for (const fire of items(system.fireOrders)) {
                if (!fire || fire.turn != window.gamedata.turn) continue;
                let mode = parseInt(fire.firingMode, 10);
                if (isNaN(mode) || mode < 1 || mode > 4) continue;
                orders.push(fire);
            }

            if (orders.length === 0) return null;
            return { systemId: system.id, fireOrders: orders };
        }

        return null;
    },


    //Not sure what this one is for, not used as far as I can see... - DK
    construcGamedata2: function construcGamedata2() {

        let tidyships: Any = window.jQuery.extend(true, {}, window.gamedata.ships); // a deep copy into a plain object: data without the ships' prototypes (not a Ship; this function is unused)

        for (let i in tidyships) {
            let ship = tidyships[i];
            ship.htmlContainer = null;
            ship.shipclickableContainer = null;
            if (window.gamedata.isMyShip(ship)) {
                for (let a = ship.movement.length - 1; a >= 0; a--) {
                    let move = ship.movement[a];
                    if (move.turn < window.gamedata.turn) {
                        ship.movement.splice(a, 1);
                    }
                }

                for (let a = ship.EW.length - 1; a >= 0; a--) {
                    let ew = ship.EW[a];
                    if (ew.turn < window.gamedata.turn) {
                        ship.EW.splice(a, 1);
                    }
                }
                let systems: SystemRowsPost = Array() as unknown as SystemRowsPost; // TYPE-ODDITY: an Array() used as a map (see SystemRowsPost)

                for (let a in ship.systems) {
                    let system = ship.systems[a];

                    if (ship.flight) {
                        let fighterSystems: SystemRowsPost = Array() as unknown as SystemRowsPost; // TYPE-ODDITY: an Array() used as a map (see SystemRowsPost)
                        for (let c in system.systems) {
                            let fightersystem = system.systems[c];

                            for (const [b, fire] of entriesNewestFirst(fightersystem.fireOrders)) {
                                if (fire.turn < window.gamedata.turn) {
                                    fightersystem.fireOrders.splice(b, 1);
                                }
                            }
                            fighterSystems[c] = { 'id': fightersystem.id, 'fireOrders': fightersystem.fireOrders };
                        }

                        systems[a] = { 'id': system.id, 'systems': fighterSystems };
                    } else {
                        let fires: FireOrder[] = Array();
                        /* Cleaned 19.8.25 - DK	                        
                        if (system.dualWeapon) {
                            for (var c in system.weapons) {
                                var weapon = system.weapons[c];
                                for (var b = weapon.fireOrders.length - 1; b >= 0; b--) {
                                    var fire = weapon.fireOrders[b];
                                    if (fire.turn < gamedata.turn) {
                                        weapon.fireOrders.splice(b, 1);
                                    }
                                }
                                fires = fires.concat(weapon.fireOrders);
                            }
                        } else {
                        */
                        for (const [b, fire] of entriesNewestFirst(system.fireOrders)) {
                            if (fire.turn < window.gamedata.turn) {
                                system.fireOrders.splice(b, 1);
                            }
                        }
                        fires = system.fireOrders;
                        //}

                        for (const [b, power] of entriesNewestFirst(system.power)) {
                            if (power.turn < window.gamedata.turn) {
                                system.power.splice(b, 1);
                            }
                        }
                        systems[a] = { 'id': system.id, 'power': system.power, 'fireOrders': fires };
                    }
                }

                ship.systems = systems;
            } else {
                ship.EW = Array();
                ship.movement = Array();
                ship.systems = Array();
            }
        }

        let gd: GamedataPost = {
            turn: window.gamedata.turn,
            phase: window.gamedata.gamephase,
            activeship: window.gamedata.activeship,
            gameid: window.gamedata.gameid,
            playerid: window.gamedata.thisplayer,
            slotid: window.gamedata.selectedSlot,
            ships: JSON.stringify(tidyships)
        };

        return gd;
    },

    successSubmit: function successSubmit(data: ServerReply) {
        window.ajaxInterface.submiting = false;
        if (data && data.error) { // ts-client-fixes: a null reply threw; parseServerData ignores it and polling carries on
            // @ts-expect-error -- legacy passes an extra argument
            (window.confirm as typeof confirm).exception(data, function () { });
            window.gamedata.waiting = false;
        } else {
            window.gamedata.parseServerData(data as unknown as ServerGameData); // the game JSON once an error reply is ruled out
        }
    },

    successRequest: function successRequest(data?: ServerReply) {
        window.ajaxInterface.submiting = false;

        // gamedata.php's APCu fast-poll reply carries the chat watermarks as a free
        // rider (see its FAST-POLL EXEMPT branch). Handing them to the chat poller lets
        // it skip its own request entirely while this game is being actively polled.
        // Guarded because chat is not present on every page that reaches this handler,
        // and the coordinator is only built once chat.php has been included.
        if (data && data.chatIds && (window as ChatPollWindow).fvChatPoll &&
            typeof (window as ChatPollWindow).fvChatPoll!.observe === 'function') { // checked just before
            (window as ChatPollWindow).fvChatPoll!.observe!(data.chatIds); // both checked just above
        }

        if (data && data.error) {
            // "Omitting required data" is what the server returns for a gameid-less
            // request (e.g. a stray poll during a page restore before gamedata is
            // ready). It's not a real error worth interrupting the user for — the
            // next poll cycle will refetch once a gameid exists. Ignore quietly.
            if (data.error === "Omitting required data") return;

            // @ts-expect-error -- legacy passes an extra argument
            (window.confirm as typeof confirm).exception(data, function () { });
            window.gamedata.waiting = false;
            return;
        }
        window.gamedata.parseServerData(data as unknown as ServerGameData | undefined); // the game JSON once an error reply is ruled out
    },

    errorAjax: function errorAjax(jqXHR: JQuery.jqXHR | null, textStatus: string | null, errorThrown: unknown) {
        console.dir(jqXHR);
        console.dir(errorThrown);
        // @ts-expect-error -- legacy passes an extra argument
        (window.confirm as typeof confirm).exception({ error: requestErrorText(jqXHR, textStatus, errorThrown) }, function () { });
    },

    startPollingGamedata: function startPollingGamedata() {

        // Guard against starting a second concurrent poll loop. The timer handle
        // lives on ajaxInterface.poll (set by setTimeout in pollGamedata); the old
        // check read gamedata.poll, which is never set, so this guard never fired
        // and double-calls leaked overlapping pollers.
        if (window.ajaxInterface.poll != null) {
            return;
        }

        window.ajaxInterface.pollActive = true;
        window.ajaxInterface.pollcount = 0;

        window.ajaxInterface.pollGamedata();
    },

    stopPolling: function stopPolling() {
        if (window.ajaxInterface.poll) {
            clearTimeout(window.ajaxInterface.poll);
        }

        window.ajaxInterface.poll = null;
        window.ajaxInterface.pollcount = 0;
        window.ajaxInterface.pollActive = false;
    },

    pollGamedata: function pollGamedata() {

        if (!window.ajaxInterface.pollActive) {
            window.ajaxInterface.stopPolling();
            return;
        }

        if (window.gamedata.waiting == false) {
            window.ajaxInterface.stopPolling();
            return;
        }

        // Safety: Reset stuck submiting flag (e.g. after tab sleep killed the XHR)
        if (window.ajaxInterface.submiting && (window.ajaxInterface as { _lastPollTime?: number })._lastPollTime &&
            Date.now() - ((window.ajaxInterface as { _lastPollTime?: number })._lastPollTime as number) > 30000) { // checked just before
            console.warn("Polling: Resetting stuck submiting flag");
            window.ajaxInterface.submiting = false;
        }

        let time = 4000;

        // detect environment
        let isLocal = (location.hostname === "localhost" || location.hostname === "127.0.0.1");
        let phase = window.gamedata.gamephase;


        // OPTIMIZATION: Throttling for background tabs
        if (document.hidden && !isLocal) {
            if (!window.ajaxInterface.submiting) window.ajaxInterface.requestGamedata();
            // Slow down to 1 minute, don't increment pollcount (pause decay)
            window.ajaxInterface.poll = setTimeout(window.ajaxInterface.pollGamedata, 60000);
            return;
        }

        if (phase === -2 && window.gamedata.rules && window.gamedata.rules.fleetTest === 1) return; //Don't poll for Fleet Test games.

        if (!window.ajaxInterface.submiting) window.ajaxInterface.requestGamedata();
        window.ajaxInterface.pollcount++;

        // --- base timings depending on mode ---
        if (isLocal) {
            // Local testing timings
            time = 3000;
        } else if (phase === -2) {
            let notReadiedYet = false;
            for (const slot of Object.values(window.gamedata.slots || {})) {
                if (slot.playerid !== null && slot.playerid == window.gamedata.thisplayer && slot.lastphase == -3) {
                    notReadiedYet = true; //Has not readied all slots yet.
                    break;
                }
            }
            // Phase -2 timings (customize as you like)
            if (notReadiedYet) {
                time = 20000;
            } else {
                time = 4000;
                if (window.ajaxInterface.pollcount > 3) time = 6000;
                if (window.ajaxInterface.pollcount > 6) time = 8000;
                if (window.ajaxInterface.pollcount > 15) time = 30000;
                if (window.ajaxInterface.pollcount > 40) time = 1800000;
            }
        } else {
            // In-Game timings
            time = 4000;
            if (window.ajaxInterface.pollcount > 3) time = 6000;
            if (window.ajaxInterface.pollcount > 6) time = 8000;
            if (window.ajaxInterface.pollcount > 15) time = 30000;
            if (window.ajaxInterface.pollcount > 40) time = 1800000;
        }

        if (window.ajaxInterface.pollcount > 300) {
            window.ajaxInterface.stopPolling();
            return;
        }


        window.ajaxInterface.poll = setTimeout(window.ajaxInterface.pollGamedata, time);
    },

    requestGamedata: function requestGamedata() {
        // No gameid means gamedata was never parsed (e.g. an error/empty baked
        // snapshot, or a restore firing before the inline parse ran). Firing the
        // fetch anyway sends gameid-less request that the server answers with
        // {"error":"Omitting required data"} — surfaced to the user as a bogus
        // "SERVER ERROR" popup. Nothing useful to fetch without a gameid, so skip.
        if (!window.gamedata.gameid) return;

        const now = Date.now();
        const lastRequest = parseInt(localStorage.getItem('fv_lastTacGamedataRequest')!) || 0;

        // F5 Spam protection: 500ms debounce across reloads
        if (now - lastRequest < 500) return;
        localStorage.setItem('fv_lastTacGamedataRequest', now as unknown as string) // legacy stores the number; setItem stringifies it;

        // prevent overlap if already running
        if (window.ajaxInterface.submiting) return;

        window.ajaxInterface.submiting = true;
        (window.ajaxInterface as { _lastPollTime?: number })._lastPollTime = now;

        window.ajaxInterface.ajaxWithRetry({
            type: 'GET',
            url: 'gamedata.php',
            dataType: 'json',
            timeout: 20000, // Prevent indefinite hang on background tab / mobile sleep
            maxAttempts: 2, // Limit retries for in-game polling too
            data: {
                turn: window.gamedata.turn,
                phase: window.gamedata.gamephase,
                activeship: window.gamedata.activeship,
                gameid: window.gamedata.gameid,
                playerid: window.gamedata.thisplayer,
                last_time: window.gamedata.lastUpdateTimestamp || 0,
                time: Date.now()
            },
            success: window.ajaxInterface.successRequest,
            error: function (xhr: JQuery.jqXHR | null, textStatus: string | null, errorThrown: string) {
                // Silent for polling — next poll cycle will retry automatically
                console.warn("Gamedata poll failed:", textStatus, errorThrown);
            },
            complete: function () {
                // always clear flag, even on error/timeout
                window.ajaxInterface.submiting = false;
            }
        });
    },

    startPollingGames: function () {
        // Polling removed as per user request (games.php loads data via PHP)
    },

    // Polling entry point for home screen
    pollGames: function () {
        if (window.gamedata.waiting === false) return;
        if (!window.gamedata.animating) {
            //animation.animateWaiting();
            window.ajaxInterface.requestAllGames();
        }
    },

    requestAllGames: function () {
        const now = Date.now();
        const lastRequest = parseInt(localStorage.getItem('fv_lastGamesRequest')!) || 0;

        // Debounce rapid triggers (using persistent storage for F5 spam protection)
        if (now - lastRequest < window.ajaxInterface.debounceDelayGames) return;
        localStorage.setItem('fv_lastGamesRequest', now as unknown as string) // legacy stores the number; setItem stringifies it;

        window.ajaxInterface.lastRequestTimeGames = now;

        // Defensive check: prevent overlap if already running
        if (window.ajaxInterface.submitingGames) {
            // Queue only the last requested call
            window.ajaxInterface.nextRequest = {};
            return;
        }

        // Mark as submitting (defensive)
        window.ajaxInterface.submitingGames = true;
        //ajaxInterface.submiting = true;  // your original flag

        // Send the AJAX request
        window.ajaxInterface._sendGameRequest();
    },

    _sendGameRequest: function () {
        window.ajaxInterface.currentRequest = {};  // placeholder for inflight request
        window.ajaxInterface.nextRequest = null;

        window.ajaxInterface.ajaxWithRetry({
            type: 'GET',
            url: 'allgames.php',
            dataType: 'json',
            maxAttempts: 2, // Limit retries to prevent piling on load
            data: {},
            success: window.ajaxInterface.successRequest,
            error: window.ajaxInterface.errorAjax,
            complete: () => {
                // Clear flags when request finishes
                window.ajaxInterface.submitingGames = false;
                //ajaxInterface.submiting = false;
                window.ajaxInterface.currentRequest = null;

                // If a request was queued while this ran, send it now
                if (window.ajaxInterface.nextRequest) {
                    window.ajaxInterface.nextRequest = null;
                    window.ajaxInterface._sendGameRequest();
                }
            }
        });
    },


    // Recent Games window on games.php. Takes callbacks rather than hardcoding a
    // renderer: the window owns its own loading/error states and must NOT raise the
    // global exception dialog on a failed fetch (it shows "Try again" in place instead).
    // Replaces getFirePhaseGames, whose endpoint built a full TacGamedata per row.
    getRecentGames: function getRecentGames(onSuccess: (data: unknown) => void, onError?: AjaxErrorCallback) {

        window.ajaxInterface.ajaxWithRetry({
            type: 'GET',
            url: 'recentgameslist.php',
            dataType: 'json',
            data: {},
            success: onSuccess,
            error: onError || window.ajaxInterface.errorAjax
        });
    },

    callServer: function (method: string, args: unknown[], callback: (data: unknown) => void, errorCallback?: AjaxErrorCallback) {
        // Simplified generic call, similar to older versions or expected by some simpler logic
        // This is a wrapper to use standard ajax or the retry mechanism

        // Construct standard payload if method is class::method
        // But here we might just want a simple POST to a generic handler or specific scripts.
        // Given existing code structure, we don't have a single entry point for "Manager::method".
        // HOWEVER, `gamelobbyloader.php` seems to take various requests, or `gamedata.php`.

        // Wait, looking at the plan: "Fetch ladder standings (via ajaxInterface -> Manager)".
        // The codebase doesn't seem to have a generic RPC mechanism exposed to public JS this easily.
        // We implemented `getLadderStandings` in `Manager.php`.
        // BUT `Manager.php` is server-side. Accessing it requires a public PHP script.

        // I need to implement a public entry point for this, OR reuse an existing one.
        // `gamedata.php` calls `Manager::submitTacGamedata` or returns gamedata.
        // `allgames.php` calls `Manager::getTacGames`.

        // I need a new public script `ladderstandings.php` or similar to bridge the gap.
        // So `callServer` here will specifically route to that.

        if (method === "Manager::getLadderStandings") {
            window.ajaxInterface.ajaxWithRetry({
                type: 'GET',
                url: 'ladderstandings.php',
                dataType: 'json',
                success: function (data: unknown) {
                    if (callback) callback(data);
                },
                error: function (xhr: JQuery.jqXHR | null, status: string | null, error: string) {
                    if (errorCallback) errorCallback(xhr, status, error);
                    else window.ajaxInterface.errorAjax(xhr, status, error);
                }
            });
            return;
        }

        if (method === "Manager::getLadderHistory") {
            let playerid = args[0];
            window.ajaxInterface.ajaxWithRetry({
                type: 'GET',
                url: 'ladderstandings.php',
                data: { action: 'history', playerid: playerid },
                dataType: 'json',
                success: function (data: unknown) {
                    if (callback) callback(data);
                },
                error: function (xhr: JQuery.jqXHR | null, status: string | null, error: string) {
                    if (errorCallback) errorCallback(xhr, status, error);
                    else window.ajaxInterface.errorAjax(xhr, status, error);
                }
            });
            return;
        }

        console.error("Unknown method in callServer: " + method);
    }

};
}

/* What ajaxInterface.js did after the literal, at load time: */
export function registerAjaxInterfaceBootstrap() {
// Tab reactivation: Immediately poll when user returns to the tab
document.addEventListener('visibilitychange', function () {
    if (!document.hidden && typeof window.gamedata !== 'undefined' &&
        window.gamedata.waiting && window.ajaxInterface.pollActive) {
        // Tab just became visible — do an immediate poll and reset decay
        window.ajaxInterface.pollcount = 0;
        if (!window.ajaxInterface.submiting) {
            window.ajaxInterface.requestGamedata();
        }
    }
});
}
