import * as React from "react";
import { createRoot, type Root } from "react-dom/client";
import PlayerSettings from "./playerSettings/PlayerSettings";
import ShipThrust from "./shipThrust/ShipThrust";
import FullScreen from "./fullScreen/FullScreen";
import Surrender from "./surrender/Surrender";
import BackToLobby from "./backToLobby/BackToLobby";
import EwButtons from "./ewButtons/EwButtons";
import WeaponList from "./system/WeaponList";
import SystemInfo from "./system/SystemInfo";
import SystemInfoMenu from "./system/SystemInfoMenu";
import { canDoAnything, type ButtonsSystem } from "./system/SystemInfoButtons";
import ShipWindowsContainer from "./shipWindow/ShipWindowsContainer";
import FighterDamageMenu from "./shipWindow/FighterDamageMenu";
import MineDamageMenu from "./shipWindow/MineDamageMenu";
import type { Ship } from "../../model/ship";

export class UIManager {
    declare parentElement: JQuery.Selector | Element | Document | JQuery | undefined; // the context jQuery looks the mount points up in (undefined: the document)
    declare roots: Map<Element, Root>;

    constructor(parentElement?: UIManager["parentElement"]) {
        this.parentElement = parentElement;
        this.roots = new Map();
    }

    getRoot(selector: string) {
        const element = jQuery(selector, this.parentElement)[0];
        if (!element) return null;

        if (!this.roots.has(element)) {
            this.roots.set(element, createRoot(element));
        }
        return this.roots.get(element);
    }

    unmountRoot(selector: string) {
        const element = jQuery(selector, this.parentElement)[0];
        if (element && this.roots.has(element)) {
            const root = this.roots.get(element);
            root!.unmount(); // has() just said it is there
            this.roots.delete(element);
        }
    }

    EwButtons(args: React.ComponentProps<typeof EwButtons>) {
        const root = this.getRoot("#showEwButtons");
        if (root) root.render(<EwButtons {...args} />);
    }

    FullScreen(args: React.ComponentProps<typeof FullScreen>) {
        const root = this.getRoot("#fullScreen");
        if (root) root.render(<FullScreen {...args} />);
    }

    Surrender(args: React.ComponentProps<typeof Surrender>) {
        const root = this.getRoot("#surrender");
        if (root) root.render(<Surrender {...args} />);
    }

    BackToLobby(args: React.ComponentProps<typeof BackToLobby>) {
        const root = this.getRoot("#backToLobby");
        if (root) root.render(<BackToLobby {...args} />);
    }

    PlayerSettings(args: React.ComponentProps<typeof PlayerSettings>) {
        const root = this.getRoot("#playerSettings");
        if (root) root.render(<PlayerSettings {...args} />);
    }

    showShipThrustUI(args: React.ComponentProps<typeof ShipThrust>) {
        const root = this.getRoot("#shipThrust");
        if (root) root.render(<ShipThrust {...args} />);
    }

    hideShipThrustUI() {
        this.unmountRoot("#shipThrust");
    }

    showWeaponList(args: React.ComponentProps<typeof WeaponList>) {
        const root = this.getRoot("#weaponList");
        if (root) root.render(<WeaponList {...args} />);
    }

    hideWeaponList() {
        this.unmountRoot("#weaponList");
    }

    showSystemInfo(args: React.ComponentProps<typeof SystemInfo>) {
        const root = this.getRoot("#systemInfoReact");
        if (root) root.render(<SystemInfo {...args} />);
    }

    hideSystemInfo() {
        this.unmountRoot("#systemInfoReact");
    }

    showSystemInfoMenu(args: React.ComponentProps<typeof SystemInfoMenu>) {
        const root = this.getRoot("#systemInfoReact");
        if (root) root.render(<SystemInfoMenu {...args} />);
    }

    hideSystemInfoMenu() {
        this.unmountRoot("#systemInfoReact");
    }

    canShowSystemInfoMenu(ship: Ship, system: ButtonsSystem) {
        return canDoAnything(ship, system);
    }

    //Pre-battle damage: the synthetic per-ordinal fighter editor for a bought lobby
    //flight. Reuses the #systemInfoReact root, so opening it replaces any system popup.
    showFighterDamageMenu(args: React.ComponentProps<typeof FighterDamageMenu>) {
        const root = this.getRoot("#systemInfoReact");
        if (root) root.render(<FighterDamageMenu {...args} />);
    }

    //Pre-battle damage: the synthetic per-copy editor for a bought bulk mine purchase.
    //Same root, same lifecycle as the fighter one.
    showMineDamageMenu(args: React.ComponentProps<typeof MineDamageMenu>) {
        const root = this.getRoot("#systemInfoReact");
        if (root) root.render(<MineDamageMenu {...args} />);
    }

    renderShipWindows(args: React.ComponentProps<typeof ShipWindowsContainer>) {
        const root = this.getRoot("#shipWindowsReact");
        if (root) root.render(<ShipWindowsContainer {...args} />);
    }
}

window.UIManager = UIManager;