-- Seed file for Tabletop Tournament Manager
-- All users have password: password123 (bcrypt hash: $2b$10$EPY0BdfmGvQ65Z62a.iUeeo8BpyC2gAed1C95.2Z/4wZcE6z9Q.r6)

-- Clean up existing data (optional, tables are dropped in schema.sql, but good practice)
DELETE FROM brackets;
DELETE FROM matches;
DELETE FROM tournament_participants;
DELETE FROM tournaments;
DELETE FROM users;

-- 1. Insert Users
INSERT INTO users (id, nickname, email, password_hash, role) VALUES
(1, 'TournamentBoss', 'organizer@example.com', '$2b$10$EPY0BdfmGvQ65Z62a.iUeeo8BpyC2gAed1C95.2Z/4wZcE6z9Q.r6', 'organizer'),
(2, 'SiteAdmin', 'admin@example.com', '$2b$10$EPY0BdfmGvQ65Z62a.iUeeo8BpyC2gAed1C95.2Z/4wZcE6z9Q.r6', 'admin'),
(3, 'TomekMTG', 'tomek@example.com', '$2b$10$EPY0BdfmGvQ65Z62a.iUeeo8BpyC2gAed1C95.2Z/4wZcE6z9Q.r6', 'user'),
(4, 'AniaPoke', 'ania@example.com', '$2b$10$EPY0BdfmGvQ65Z62a.iUeeo8BpyC2gAed1C95.2Z/4wZcE6z9Q.r6', 'user'),
(5, 'KamilWarhammer', 'kamil@example.com', '$2b$10$EPY0BdfmGvQ65Z62a.iUeeo8BpyC2gAed1C95.2Z/4wZcE6z9Q.r6', 'user'),
(6, 'PiotrTabletop', 'piotr@example.com', '$2b$10$EPY0BdfmGvQ65Z62a.iUeeo8BpyC2gAed1C95.2Z/4wZcE6z9Q.r6', 'user'),
(7, 'MartaTGC', 'marta@example.com', '$2b$10$EPY0BdfmGvQ65Z62a.iUeeo8BpyC2gAed1C95.2Z/4wZcE6z9Q.r6', 'user'),
(8, 'JanekDraft', 'janek@example.com', '$2b$10$EPY0BdfmGvQ65Z62a.iUeeo8BpyC2gAed1C95.2Z/4wZcE6z9Q.r6', 'user');

-- 2. Insert Tournaments
-- Tournament 1: Open registration for Warhammer
-- Tournament 2: Active tournament for Pokémon TCG (4 players, bracket generated)
-- Tournament 3: Completed tournament for Magic: The Gathering (4 players, bracket finished)
INSERT INTO tournaments (id, name, game, description, max_players, status, date, created_by) VALUES
(1, 'Warhammer 40k: Grand Clash', 'Warhammer', 'Lokalny turniej Warhammer 40,000 na 1000 punktów. Gramy w trybie swiss / single elimination w zależności od liczby graczy.', 16, 'open', '2026-06-15 10:00:00', 1),
(2, 'Pokémon TCG Spring Cup', 'Pokémon TCG', 'Sezonowy puchar Pokémon TCG. Wymagane talie w formacie Standard.', 8, 'active', '2026-05-28 11:30:00', 1),
(3, 'Magic The Gathering: Modern Masters', 'Magic: The Gathering', 'Szybki turniej w formacie Modern. Nagrody w postaci boosterów.', 4, 'completed', '2026-05-20 14:00:00', 2);

-- 3. Insert Tournament Participants
-- Tournament 1 (Open): TomekMTG, AniaPoke, KamilWarhammer enrolled
INSERT INTO tournament_participants (tournament_id, user_id) VALUES
(1, 3), (1, 4), (1, 5);

-- Tournament 2 (Active): TomekMTG, AniaPoke, KamilWarhammer, PiotrTabletop enrolled
INSERT INTO tournament_participants (tournament_id, user_id) VALUES
(2, 3), (2, 4), (2, 5), (2, 6);

-- Tournament 3 (Completed): TomekMTG, AniaPoke, MartaTGC, JanekDraft enrolled
INSERT INTO tournament_participants (tournament_id, user_id) VALUES
(3, 3), (3, 4), (3, 7), (3, 8);

-- 4. Insert Brackets
INSERT INTO brackets (id, tournament_id, generated_at) VALUES
(1, 2, '2026-05-27 12:00:00'),
(2, 3, '2026-05-20 14:05:00');

-- 5. Insert Matches
-- Tournament 2 (Active): 4 players -> 2 rounds
-- Round 1:
-- Match 0: TomekMTG (3) vs AniaPoke (4) -> Pending
-- Match 1: KamilWarhammer (5) vs PiotrTabletop (6) -> Pending
-- Round 2 (Final):
-- Match 0: NULL vs NULL -> Pending
INSERT INTO matches (id, tournament_id, round, match_index, player1_id, player2_id, winner_id, status) VALUES
(1, 2, 1, 0, 3, 4, NULL, 'pending'),
(2, 2, 1, 1, 5, 6, NULL, 'pending'),
(3, 2, 2, 0, NULL, NULL, NULL, 'pending');

-- Tournament 3 (Completed): 4 players -> 2 rounds
-- Round 1:
-- Match 0: TomekMTG (3) vs AniaPoke (4) -> Winner: TomekMTG (3)
-- Match 1: MartaTGC (7) vs JanekDraft (8) -> Winner: MartaTGC (7)
-- Round 2 (Final):
-- Match 0: TomekMTG (3) vs MartaTGC (7) -> Winner: TomekMTG (3)
INSERT INTO matches (id, tournament_id, round, match_index, player1_id, player2_id, winner_id, status) VALUES
(4, 3, 1, 0, 3, 4, 3, 'completed'),
(5, 3, 1, 1, 7, 8, 7, 'completed'),
(6, 3, 2, 0, 3, 7, 3, 'completed');
