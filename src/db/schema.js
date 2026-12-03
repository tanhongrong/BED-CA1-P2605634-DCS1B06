import { sql } from 'drizzle-orm';
import { check, foreignKey, integer, primaryKey, sqliteTable, text, unique } from 'drizzle-orm/sqlite-core';

const createdAt = () => integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`);

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  email: text('email').notNull().unique(),
  password: text('password'),
  createdAt: createdAt(),
});

export const userProfiles = sqliteTable('user_profiles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().unique().references(() => users.id),
  firstName: text('first_name'),
  lastName: text('last_name'),
  bio: text('bio'),
  createdAt: createdAt(),
});

export const locations = sqliteTable('locations', {
  id: text('id').primaryKey().notNull(),
  name: text('name').notNull(),
  kind: text('kind', { enum: ['safehouse', 'ripperdoc', 'weapons_dealer', 'fixer', 'mission'] }).notNull(),
  description: text('description').notNull(),
});

export const characters = sqliteTable('characters', {
  id: integer('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  role: text('role', { enum: ['solo', 'netrunner'] }).notNull(),
  lifepath: text('lifepath', { mode: 'json' }).notNull(),
  intelligence: integer('intelligence').notNull(),
  reflexes: integer('reflexes').notNull(),
  dexterity: integer('dexterity').notNull(),
  technique: integer('technique').notNull(),
  cool: integer('cool').notNull(),
  will: integer('will').notNull(),
  luck: integer('luck').notNull(),
  movement: integer('movement').notNull(),
  body: integer('body').notNull(),
  empathy: integer('empathy').notNull(),
  maxHp: integer('max_hp').notNull(),
  hp: integer('hp').notNull(),
  maxHumanity: integer('max_humanity').notNull(),
  humanity: integer('humanity').notNull(),
  eddies: integer('eddies').notNull().default(0),
  streetCred: integer('street_cred').notNull().default(0),
  locationId: text('location_id').references(() => locations.id),
  createdAt: createdAt(),
}, (t) => [
  check('character_hp_bounds', sql`${t.maxHp} > 0 AND ${t.hp} BETWEEN 0 AND ${t.maxHp}`),
  check('character_humanity_bounds', sql`${t.maxHumanity} >= 0 AND ${t.humanity} BETWEEN 0 AND ${t.maxHumanity}`),
  check('character_balances_nonnegative', sql`${t.eddies} >= 0 AND ${t.streetCred} >= 0`),
]);

const characterId = () => integer('character_id').notNull().references(() => characters.id, { onDelete: 'cascade' });

export const characterSkills = sqliteTable('character_skills', {
  characterId: characterId(),
  skill: text('skill').notNull(),
  level: integer('level').notNull().default(0),
}, (t) => [primaryKey({ columns: [t.characterId, t.skill] })]);

export const items = sqliteTable('items', {
  id: text('id').primaryKey().notNull(),
  name: text('name').notNull(),
  kind: text('kind', { enum: ['weapon', 'armor', 'ammo', 'quickhack', 'cyberware', 'upgrade'] }).notNull(),
  basePrice: integer('base_price').notNull(),
  // Category-specific rules such as firing modes, armor SP, RAM cost or cyberware slot.
  rules: text('rules', { mode: 'json' }).notNull(),
}, (t) => [check('item_price_nonnegative', sql`${t.basePrice} >= 0`)]);

export const inventory = sqliteTable('inventory', {
  id: integer('id').primaryKey(),
  characterId: characterId(),
  itemId: text('item_id').notNull().references(() => items.id),
  quantity: integer('quantity').notNull().default(1),
  loadedAmmo: integer('loaded_ammo').notNull().default(0),
  armorSp: integer('armor_sp'),
}, (t) => [
  unique().on(t.characterId, t.id),
  check('inventory_values_valid', sql`${t.quantity} > 0 AND ${t.loadedAmmo} >= 0 AND ${t.armorSp} >= 0`),
]);

export const loadout = sqliteTable('loadout', {
  characterId: characterId(),
  slot: text('slot').notNull(),
  position: integer('position').notNull().default(1),
  inventoryId: integer('inventory_id').notNull(),
}, (t) => [
  primaryKey({ columns: [t.characterId, t.slot, t.position] }),
  unique().on(t.inventoryId),
  foreignKey({ columns: [t.characterId, t.inventoryId], foreignColumns: [inventory.characterId, inventory.id] }).onDelete('cascade'),
]);

export const weaponUpgrades = sqliteTable('weapon_upgrades', {
  weaponInventoryId: integer('weapon_inventory_id').notNull().references(() => inventory.id, { onDelete: 'cascade' }),
  upgradeId: text('upgrade_id').notNull().references(() => items.id),
}, (t) => [primaryKey({ columns: [t.weaponInventoryId, t.upgradeId] })]);

export const shopOffers = sqliteTable('shop_offers', {
  locationId: text('location_id').notNull().references(() => locations.id),
  itemId: text('item_id').notNull().references(() => items.id),
  price: integer('price').notNull(),
}, (t) => [
  primaryKey({ columns: [t.locationId, t.itemId] }),
  check('offer_price_nonnegative', sql`${t.price} >= 0`),
]);

export const criticalInjuries = sqliteTable('critical_injuries', {
  id: integer('id').primaryKey(),
  characterId: characterId(),
  injury: text('injury').notNull(),
  createdAt: createdAt(),
  treatedAt: integer('treated_at', { mode: 'timestamp' }),
});

export const missionTemplates = sqliteTable('mission_templates', {
  id: text('id').primaryKey().notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  fixer: text('fixer').notNull(),
  locationId: text('location_id').notNull().references(() => locations.id),
  repeatable: integer('repeatable', { mode: 'boolean' }).notNull().default(false),
  eddiesReward: integer('eddies_reward').notNull(),
  streetCredReward: integer('street_cred_reward').notNull(),
});

export const missionStages = sqliteTable('mission_stages', {
  id: integer('id').primaryKey(),
  missionId: text('mission_id').notNull().references(() => missionTemplates.id, { onDelete: 'cascade' }),
  stageKey: text('stage_key').notNull(),
  narrative: text('narrative').notNull(),
  choices: text('choices', { mode: 'json' }).notNull(),
}, (t) => [unique().on(t.missionId, t.stageKey)]);

export const missionRuns = sqliteTable('mission_runs', {
  id: integer('id').primaryKey(),
  characterId: characterId(),
  missionId: text('mission_id').notNull().references(() => missionTemplates.id),
  status: text('status', { enum: ['available', 'active', 'completed', 'failed', 'abandoned'] }).notNull().default('available'),
  stageKey: text('stage_key'),
  state: text('state', { mode: 'json' }).notNull().default(sql`'{}'`),
  outcome: text('outcome'),
  rewardedAt: integer('rewarded_at', { mode: 'timestamp' }),
  createdAt: createdAt(),
});

export const enemyTemplates = sqliteTable('enemy_templates', {
  id: text('id').primaryKey().notNull(),
  name: text('name').notNull(),
  stats: text('stats', { mode: 'json' }).notNull(),
  weaponId: text('weapon_id').references(() => items.id),
});

export const travelEvents = sqliteTable('travel_events', {
  id: text('id').primaryKey().notNull(),
  title: text('title').notNull(),
  category: text('category', { enum: ['positive', 'neutral', 'dangerous'] }).notNull(),
  choices: text('choices', { mode: 'json' }).notNull(),
});

export const journeys = sqliteTable('journeys', {
  id: integer('id').primaryKey(),
  characterId: characterId(),
  originId: text('origin_id').notNull().references(() => locations.id),
  destinationId: text('destination_id').notNull().references(() => locations.id),
  eventId: text('event_id').references(() => travelEvents.id),
  status: text('status', { enum: ['pending', 'completed', 'abandoned'] }).notNull().default('pending'),
  outcome: text('outcome'),
  createdAt: createdAt(),
});

export const encounters = sqliteTable('encounters', {
  id: integer('id').primaryKey(),
  characterId: characterId(),
  missionRunId: integer('mission_run_id').references(() => missionRuns.id, { onDelete: 'cascade' }),
  journeyId: integer('journey_id').references(() => journeys.id, { onDelete: 'cascade' }),
  status: text('status', { enum: ['active', 'victory', 'defeat', 'retreated'] }).notNull().default('active'),
  round: integer('round').notNull().default(1),
  turnIndex: integer('turn_index').notNull().default(0),
  createdAt: createdAt(),
});

export const combatants = sqliteTable('combatants', {
  id: integer('id').primaryKey(),
  encounterId: integer('encounter_id').notNull().references(() => encounters.id, { onDelete: 'cascade' }),
  enemyId: text('enemy_id').references(() => enemyTemplates.id),
  initiative: integer('initiative').notNull(),
  hp: integer('hp').notNull(),
  armorSp: integer('armor_sp').notNull(),
  loadedAmmo: integer('loaded_ammo'),
  spareAmmo: integer('spare_ammo'),
  ram: integer('ram'),
  // Temporary effects, action counts and cooldowns belong to this encounter.
  state: text('state', { mode: 'json' }).notNull().default(sql`'{}'`),
}, (t) => [
  check('combatant_resources_nonnegative', sql`${t.hp} >= 0 AND ${t.armorSp} >= 0 AND ${t.loadedAmmo} >= 0 AND ${t.spareAmmo} >= 0 AND ${t.ram} >= 0`),
]);

export const combatLogs = sqliteTable('combat_logs', {
  id: integer('id').primaryKey(),
  encounterId: integer('encounter_id').notNull().references(() => encounters.id, { onDelete: 'cascade' }),
  round: integer('round').notNull(),
  action: text('action').notNull(),
  result: text('result', { mode: 'json' }).notNull(),
});
