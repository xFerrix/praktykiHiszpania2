"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = __importDefault(require("../db"));
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// GET /tournaments - List tournaments with filters
router.get('/', async (req, res) => {
    try {
        const { game, status, search } = req.query;
        const where = {};
        if (game) {
            where.game = String(game);
        }
        if (status) {
            where.status = String(status);
        }
        if (search) {
            where.name = {
                contains: String(search)
            };
        }
        const tournaments = await db_1.default.tournament.findMany({
            where,
            orderBy: { date: 'asc' },
            include: {
                creator: {
                    select: { id: true, nickname: true }
                },
                _count: {
                    select: { tournament_participants: true }
                }
            }
        });
        return res.json(tournaments);
    }
    catch (error) {
        console.error('Błąd pobierania turniejów:', error);
        return res.status(500).json({ error: 'Wystąpił błąd serwera podczas pobierania turniejów.' });
    }
});
// GET /tournaments/:id - Get detailed tournament
router.get('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Nieprawidłowe ID turnieju.' });
        }
        const tournament = await db_1.default.tournament.findUnique({
            where: { id },
            include: {
                creator: {
                    select: { id: true, nickname: true }
                },
                tournament_participants: {
                    include: {
                        user: {
                            select: { id: true, nickname: true, email: true }
                        }
                    }
                },
                matches: {
                    orderBy: [
                        { round: 'asc' },
                        { match_index: 'asc' }
                    ],
                    include: {
                        player1: { select: { id: true, nickname: true } },
                        player2: { select: { id: true, nickname: true } },
                        winner: { select: { id: true, nickname: true } }
                    }
                }
            }
        });
        if (!tournament) {
            return res.status(404).json({ error: 'Nie znaleziono turnieju.' });
        }
        return res.json(tournament);
    }
    catch (error) {
        console.error('Błąd pobierania turnieju:', error);
        return res.status(500).json({ error: 'Wystąpił błąd serwera.' });
    }
});
// POST /tournaments - Create tournament (Organizer/Admin only)
router.post('/', auth_1.authenticate, (0, auth_1.requireRole)(['organizer', 'admin']), async (req, res) => {
    try {
        const { name, game, description, max_players, date } = req.body;
        const userId = req.user.id;
        if (!name || !game || !max_players || !date) {
            return res.status(400).json({ error: 'Nazwa, gra, limit graczy oraz data są wymagane.' });
        }
        const maxPlayersNum = Number(max_players);
        if (isNaN(maxPlayersNum) || maxPlayersNum < 2) {
            return res.status(400).json({ error: 'Maksymalna liczba graczy musi wynosić co najmniej 2.' });
        }
        const parsedDate = new Date(date);
        if (isNaN(parsedDate.getTime())) {
            return res.status(400).json({ error: 'Podano nieprawidłowy format daty.' });
        }
        const tournament = await db_1.default.tournament.create({
            data: {
                name,
                game,
                description: description || '',
                max_players: maxPlayersNum,
                date: parsedDate,
                created_by: userId,
                status: 'open'
            }
        });
        return res.status(201).json(tournament);
    }
    catch (error) {
        console.error('Błąd tworzenia turnieju:', error);
        return res.status(500).json({ error: 'Wystąpił błąd serwera podczas tworzenia turnieju.' });
    }
});
// PUT /tournaments/:id - Edit tournament details (Organizer/Admin only)
router.put('/:id', auth_1.authenticate, (0, auth_1.requireRole)(['organizer', 'admin']), async (req, res) => {
    try {
        const id = Number(req.params.id);
        const userId = req.user.id;
        const userRole = req.user.role;
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Nieprawidłowe ID turnieju.' });
        }
        const tournament = await db_1.default.tournament.findUnique({
            where: { id }
        });
        if (!tournament) {
            return res.status(404).json({ error: 'Nie znaleziono turnieju.' });
        }
        // Check ownership (only creator or admin can edit)
        if (tournament.created_by !== userId && userRole !== 'admin') {
            return res.status(403).json({ error: 'Brak uprawnień do edycji tego turnieju.' });
        }
        const { name, game, description, max_players, date } = req.body;
        const dataToUpdate = {};
        if (name)
            dataToUpdate.name = name;
        if (game)
            dataToUpdate.game = game;
        if (description !== undefined)
            dataToUpdate.description = description;
        if (date) {
            const parsedDate = new Date(date);
            if (isNaN(parsedDate.getTime())) {
                return res.status(400).json({ error: 'Podano nieprawidłową datę.' });
            }
            dataToUpdate.date = parsedDate;
        }
        if (max_players) {
            const maxPlayersNum = Number(max_players);
            if (isNaN(maxPlayersNum) || maxPlayersNum < 2) {
                return res.status(400).json({ error: 'Maksymalna liczba graczy musi wynosić co najmniej 2.' });
            }
            // If active/completed, we shouldn't change the limit below current registered player count if bracket generated
            if (tournament.status !== 'open') {
                return res.status(400).json({ error: 'Nie można edytować parametrów turnieju po jego rozpoczęciu.' });
            }
            // Check current participant count
            const participantCount = await db_1.default.tournamentParticipant.count({
                where: { tournament_id: id }
            });
            if (maxPlayersNum < participantCount) {
                return res.status(400).json({ error: `Nie można zmniejszyć limitu graczy poniżej liczby już zapisanych osób (${participantCount}).` });
            }
            dataToUpdate.max_players = maxPlayersNum;
        }
        const updatedTournament = await db_1.default.tournament.update({
            where: { id },
            data: dataToUpdate
        });
        return res.json(updatedTournament);
    }
    catch (error) {
        console.error('Błąd edycji turnieju:', error);
        return res.status(500).json({ error: 'Wystąpił błąd serwera podczas edycji turnieju.' });
    }
});
// DELETE /tournaments/:id - Delete tournament (Organizer/Admin only)
router.delete('/:id', auth_1.authenticate, (0, auth_1.requireRole)(['organizer', 'admin']), async (req, res) => {
    try {
        const id = Number(req.params.id);
        const userId = req.user.id;
        const userRole = req.user.role;
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Nieprawidłowe ID turnieju.' });
        }
        const tournament = await db_1.default.tournament.findUnique({
            where: { id }
        });
        if (!tournament) {
            return res.status(404).json({ error: 'Nie znaleziono turnieju.' });
        }
        // Check ownership
        if (tournament.created_by !== userId && userRole !== 'admin') {
            return res.status(403).json({ error: 'Brak uprawnień do usunięcia tego turnieju.' });
        }
        await db_1.default.tournament.delete({
            where: { id }
        });
        return res.json({ message: 'Turniej został pomyślnie usunięty.' });
    }
    catch (error) {
        console.error('Błąd usuwania turnieju:', error);
        return res.status(500).json({ error: 'Wystąpił błąd serwera podczas usuwania turnieju.' });
    }
});
// POST /tournaments/:id/join - Join tournament
router.post('/:id/join', auth_1.authenticate, async (req, res) => {
    try {
        const tournamentId = Number(req.params.id);
        const userId = req.user.id;
        if (isNaN(tournamentId)) {
            return res.status(400).json({ error: 'Nieprawidłowe ID turnieju.' });
        }
        const tournament = await db_1.default.tournament.findUnique({
            where: { id: tournamentId },
            include: {
                tournament_participants: true
            }
        });
        if (!tournament) {
            return res.status(404).json({ error: 'Nie znaleziono turnieju.' });
        }
        if (tournament.status !== 'open') {
            return res.status(400).json({ error: 'Zapisy na ten turniej są już zamknięte.' });
        }
        if (tournament.tournament_participants.some(p => p.user_id === userId)) {
            return res.status(400).json({ error: 'Jesteś już zapisany na ten turniej.' });
        }
        if (tournament.tournament_participants.length >= tournament.max_players) {
            return res.status(400).json({ error: 'Turniej osiągnął już maksymalny limit graczy.' });
        }
        const participant = await db_1.default.tournamentParticipant.create({
            data: {
                tournament_id: tournamentId,
                user_id: userId
            }
        });
        return res.status(201).json(participant);
    }
    catch (error) {
        console.error('Błąd zapisywania na turniej:', error);
        return res.status(500).json({ error: 'Wystąpił błąd serwera podczas zapisywania na turniej.' });
    }
});
// POST /tournaments/:id/leave - Leave tournament
router.post('/:id/leave', auth_1.authenticate, async (req, res) => {
    try {
        const tournamentId = Number(req.params.id);
        const userId = req.user.id;
        if (isNaN(tournamentId)) {
            return res.status(400).json({ error: 'Nieprawidłowe ID turnieju.' });
        }
        const tournament = await db_1.default.tournament.findUnique({
            where: { id: tournamentId }
        });
        if (!tournament) {
            return res.status(404).json({ error: 'Nie znaleziono turnieju.' });
        }
        if (tournament.status !== 'open') {
            return res.status(400).json({ error: 'Nie możesz wypisać się z turnieju, który już się rozpoczął.' });
        }
        // Check if enrolled
        const enrollment = await db_1.default.tournamentParticipant.findUnique({
            where: {
                unique_participant: {
                    tournament_id: tournamentId,
                    user_id: userId
                }
            }
        });
        if (!enrollment) {
            return res.status(400).json({ error: 'Nie jesteś zapisany na ten turniej.' });
        }
        await db_1.default.tournamentParticipant.delete({
            where: {
                id: enrollment.id
            }
        });
        return res.json({ message: 'Pomyślnie wypisano się z turnieju.' });
    }
    catch (error) {
        console.error('Błąd wypisywania się z turnieju:', error);
        return res.status(500).json({ error: 'Wystąpił błąd serwera.' });
    }
});
// POST /tournaments/:id/bracket/generate - Generate bracket
router.post('/:id/bracket/generate', auth_1.authenticate, (0, auth_1.requireRole)(['organizer', 'admin']), async (req, res) => {
    try {
        const tournamentId = Number(req.params.id);
        const userId = req.user.id;
        const userRole = req.user.role;
        if (isNaN(tournamentId)) {
            return res.status(400).json({ error: 'Nieprawidłowe ID turnieju.' });
        }
        const tournament = await db_1.default.tournament.findUnique({
            where: { id: tournamentId },
            include: {
                tournament_participants: {
                    include: {
                        user: true
                    }
                }
            }
        });
        if (!tournament) {
            return res.status(404).json({ error: 'Nie znaleziono turnieju.' });
        }
        // Check authorization
        if (tournament.created_by !== userId && userRole !== 'admin') {
            return res.status(403).json({ error: 'Tylko organizator turnieju lub administrator może wygenerować drabinkę.' });
        }
        if (tournament.status !== 'open') {
            return res.status(400).json({ error: 'Drabinka może być wygenerowana tylko raz przed startem turnieju.' });
        }
        const participants = tournament.tournament_participants.map(p => p.user);
        const N = participants.length;
        if (N < 2) {
            return res.status(400).json({ error: 'Turniej musi mieć co najmniej 2 uczestników, aby wygenerować drabinkę.' });
        }
        // Shuffle participants for fair pairing
        const shuffled = [...participants].sort(() => Math.random() - 0.5);
        // Calculate next power of 2
        let S = 2;
        let k = 1;
        while (S < N) {
            S *= 2;
            k++;
        }
        // Insert Bracket record
        await db_1.default.bracket.create({
            data: {
                tournament_id: tournamentId
            }
        });
        // Delete any old matches (should be none, but safety first)
        await db_1.default.match.deleteMany({
            where: { tournament_id: tournamentId }
        });
        // Generate matches array in order of rounds
        const matchesToInsert = [];
        for (let r = 1; r <= k; r++) {
            const matchesInRound = Math.pow(2, k - r);
            for (let i = 0; i < matchesInRound; i++) {
                matchesToInsert.push({
                    tournament_id: tournamentId,
                    round: r,
                    match_index: i,
                    player1_id: null,
                    player2_id: null,
                    winner_id: null,
                    status: 'pending'
                });
            }
        }
        // Batch insert empty matches
        await db_1.default.match.createMany({
            data: matchesToInsert
        });
        // Fetch newly created matches
        const allMatches = await db_1.default.match.findMany({
            where: { tournament_id: tournamentId },
            orderBy: [
                { round: 'asc' },
                { match_index: 'asc' }
            ]
        });
        // Group matches by round for processing
        const matchesByRound = {};
        for (const m of allMatches) {
            if (!matchesByRound[m.round]) {
                matchesByRound[m.round] = [];
            }
            matchesByRound[m.round].push(m);
        }
        // Seed Round 1
        const r1Matches = matchesByRound[1];
        for (let i = 0; i < r1Matches.length; i++) {
            const match = r1Matches[i];
            const p1 = shuffled[2 * i] || null;
            const p2 = shuffled[2 * i + 1] || null;
            await db_1.default.match.update({
                where: { id: match.id },
                data: {
                    player1_id: p1 ? p1.id : null,
                    player2_id: p2 ? p2.id : null
                }
            });
        }
        // Propagate byes round by round
        for (let r = 1; r <= k; r++) {
            const roundMatches = await db_1.default.match.findMany({
                where: { tournament_id: tournamentId, round: r },
                orderBy: { match_index: 'asc' }
            });
            for (const match of roundMatches) {
                const p1 = match.player1_id;
                const p2 = match.player2_id;
                // Condition A: player 1 is seeded, player 2 is empty
                if (p1 !== null && p2 === null) {
                    // Player 1 advances automatically
                    await db_1.default.match.update({
                        where: { id: match.id },
                        data: {
                            winner_id: p1,
                            status: 'bye'
                        }
                    });
                    if (r < k) {
                        const nextRound = r + 1;
                        const nextIndex = Math.floor(match.match_index / 2);
                        const isPlayer1 = match.match_index % 2 === 0;
                        const nextMatch = await db_1.default.match.findFirst({
                            where: { tournament_id: tournamentId, round: nextRound, match_index: nextIndex }
                        });
                        if (nextMatch) {
                            await db_1.default.match.update({
                                where: { id: nextMatch.id },
                                data: isPlayer1 ? { player1_id: p1 } : { player2_id: p1 }
                            });
                        }
                    }
                }
                // Condition B: player 2 is seeded, player 1 is empty (rare, but handles general propagation)
                else if (p1 === null && p2 !== null) {
                    await db_1.default.match.update({
                        where: { id: match.id },
                        data: {
                            winner_id: p2,
                            status: 'bye'
                        }
                    });
                    if (r < k) {
                        const nextRound = r + 1;
                        const nextIndex = Math.floor(match.match_index / 2);
                        const isPlayer1 = match.match_index % 2 === 0;
                        const nextMatch = await db_1.default.match.findFirst({
                            where: { tournament_id: tournamentId, round: nextRound, match_index: nextIndex }
                        });
                        if (nextMatch) {
                            await db_1.default.match.update({
                                where: { id: nextMatch.id },
                                data: isPlayer1 ? { player1_id: p2 } : { player2_id: p2 }
                            });
                        }
                    }
                }
                // Condition C: both are empty (double bye)
                else if (p1 === null && p2 === null) {
                    await db_1.default.match.update({
                        where: { id: match.id },
                        data: {
                            status: 'completed',
                            winner_id: null
                        }
                    });
                    if (r < k) {
                        const nextRound = r + 1;
                        const nextIndex = Math.floor(match.match_index / 2);
                        const isPlayer1 = match.match_index % 2 === 0;
                        const nextMatch = await db_1.default.match.findFirst({
                            where: { tournament_id: tournamentId, round: nextRound, match_index: nextIndex }
                        });
                        if (nextMatch) {
                            await db_1.default.match.update({
                                where: { id: nextMatch.id },
                                data: isPlayer1 ? { player1_id: null } : { player2_id: null }
                            });
                        }
                    }
                }
            }
        }
        // Set tournament status to 'active'
        await db_1.default.tournament.update({
            where: { id: tournamentId },
            data: {
                status: 'active'
            }
        });
        return res.json({ message: 'Drabinka została pomyślnie wygenerowana.' });
    }
    catch (error) {
        console.error('Błąd generowania drabinki:', error);
        return res.status(500).json({ error: 'Wystąpił błąd serwera podczas generowania drabinki.' });
    }
});
// GET /tournaments/:id/bracket - Get bracket details grouped by round
router.get('/:id/bracket', async (req, res) => {
    try {
        const tournamentId = Number(req.params.id);
        if (isNaN(tournamentId)) {
            return res.status(400).json({ error: 'Nieprawidłowe ID turnieju.' });
        }
        const matches = await db_1.default.match.findMany({
            where: { tournament_id: tournamentId },
            orderBy: [
                { round: 'asc' },
                { match_index: 'asc' }
            ],
            include: {
                player1: { select: { id: true, nickname: true } },
                player2: { select: { id: true, nickname: true } },
                winner: { select: { id: true, nickname: true } }
            }
        });
        // Group by rounds
        const rounds = {};
        for (const match of matches) {
            if (!rounds[match.round]) {
                rounds[match.round] = [];
            }
            rounds[match.round].push(match);
        }
        return res.json(rounds);
    }
    catch (error) {
        console.error('Błąd pobierania drabinki:', error);
        return res.status(500).json({ error: 'Wystąpił błąd serwera podczas pobierania drabinki.' });
    }
});
exports.default = router;
