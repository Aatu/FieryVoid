-- Ship variants (SHIP_VARIANTS_PLAN.md step 4): a player's own versions of ship classes, made in the ship
-- editor by players with the 'make_variants' permission. A variant is a list of changes over its PHP class
-- (source/server/model/ships/ShipVariant.php); every save is a new immutable version, and a game's ship
-- records the version it was bought with, so editing a variant never changes a running game.

-- A variant: its identity and owner. Never deleted (games keep using its versions); `deleted` only hides it.
CREATE TABLE IF NOT EXISTS `ship_variant` (
  `id`                int(11)      NOT NULL AUTO_INCREMENT,
  `base_class`        varchar(45)  NOT NULL,           -- the PHP class, as in tac_ship.phpclass
  `name`              varchar(100) NOT NULL,           -- shown in the lobby
  `owner_id`          int(11)      NOT NULL,           -- player.id
  `latest_version_id` int(11)      DEFAULT NULL,       -- what the owner buys and edits
  `broken`            varchar(500) DEFAULT NULL,       -- the latest check's errors after a base class change; NULL = fine
  `deleted`           tinyint(1)   NOT NULL DEFAULT 0,
  `created_at`        datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `owner` (`owner_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Every save: an immutable version. Rows are only ever inserted (DBManager has no UPDATE or DELETE for them).
CREATE TABLE IF NOT EXISTS `ship_variant_version` (
  `id`         int(11)      NOT NULL AUTO_INCREMENT,   -- what tac_ship.variantversionid stores
  `variant_id` int(11)      NOT NULL,
  `version_no` int(11)      NOT NULL,                  -- 1, 2, 3... within the variant
  `definition` mediumtext   NOT NULL,                  -- the JSON ShipVariant takes; checked before insert
  `def_hash`   char(64)     NOT NULL,                  -- sha256 of the definition: a save that changes nothing adds no version
  `created_by` int(11)      NOT NULL,
  `created_at` datetime     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `note`       varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `variant_no` (`variant_id`, `version_no`),
  CONSTRAINT `fk_version_variant` FOREIGN KEY (`variant_id`) REFERENCES `ship_variant` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Permissions by name ('make_variants'), apart from player.accesslevel (5 = admin, which may do everything).
CREATE TABLE IF NOT EXISTS `player_permission` (
  `player_id`  int(11)     NOT NULL,
  `permission` varchar(32) NOT NULL,
  `granted_by` int(11)     NOT NULL,
  `granted_at` datetime    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`player_id`, `permission`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- The game snapshot: the version a ship was bought as (NULL: the plain PHP class). phpclass stays the base class.
ALTER TABLE `tac_ship`       ADD COLUMN IF NOT EXISTS `variantversionid` int(11) DEFAULT NULL;
ALTER TABLE `tac_saved_ship` ADD COLUMN IF NOT EXISTS `variantversionid` int(11) DEFAULT NULL;
