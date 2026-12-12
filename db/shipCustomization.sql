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
