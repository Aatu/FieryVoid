-- A player's customization of a ship's look (the lobby's Appearance; source/server/lib/ShipCustomization.php):
-- one JSON object per ship, { "materials": { name: "#rrggbb" } }, checked against img/3d/ships.json's player marks.
-- Its own table, keyed by the ship's id: written when the fleet is readied (DBManager::submitShip's caller) and by
-- saveShipCustomization.php, read with the ships (DBManager::getCustomizationsForShips).
CREATE TABLE IF NOT EXISTS `tac_ship_customization` (
  `shipid` int(11) NOT NULL,
  `gameid` int(11) NOT NULL,
  `customization` text NOT NULL,
  PRIMARY KEY (`shipid`),
  KEY `gameid` (`gameid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8;

-- A saved fleet's ships keep their customization (ajaxInterface.constructSavedShips; Manager::submitSavedFleet,
-- read back by DBManager::getSavedShips): keyed by tac_saved_ship.id, gone with the ship or the list.
CREATE TABLE IF NOT EXISTS `tac_saved_customization` (
  `shipid` int(11) NOT NULL,
  `listid` int(11) NOT NULL,
  `customization` text NOT NULL,
  PRIMARY KEY (`shipid`),
  KEY `idx_listid` (`listid`),
  CONSTRAINT `fk_custom_ship` FOREIGN KEY (`shipid`) REFERENCES `tac_saved_ship` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_custom_list` FOREIGN KEY (`listid`) REFERENCES `tac_saved_list` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;
