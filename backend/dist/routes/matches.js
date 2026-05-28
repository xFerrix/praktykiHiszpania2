"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_1 = __importDefault(require("../db"));
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Helper function to recursively advance a player and handle byes
async function advancePlayer(tournamentId, round, matchIndex, winnerId) {
    // 1. Check if this was the final round
    // Find all matches in this round to see if it's the final
    const totalMatchesInRound = await db_1.default.match.count({
        where: { tournament_id: tournamentId, round }
    });
    if (totalMatchesInRound === 1) {
        // This was the final! Tournament is complete.
        await db_1.default.tournament.update({
            where: { id: tournamentId },
            data: { status: 'completed' }
        });
        return;
    }
    // 2. Not the final, find the next match details
    const nextRound = round + 1;
    const nextIndex = Math.floor(matchIndex / 2);
    const isPlayer1 = matchIndex % 2 === 0;
    // Find the next round match
    const nextMatch = await db_1.default.match.findFirst({
        where: {
            tournament_id: tournamentId,
            round: nextRound,
            match_index: nextIndex
        }
    });
    if (!nextMatch)
        return;
    // Update the next match with the winner
    const updatedNextMatch = await db_1.default.match.update({
        where: { id: nextMatch.id },
        data: isPlayer1 ? { player1_id: winnerId } : { player2_id: winnerId }
    });
    // 3. Check if the next match now has a bye
    // This happens if the other slot is NULL and the feeder match for that slot has already been resolved as empty (winner = null)
    const p1 = updatedNextMatch.player1_id;
    const p2 = updatedNextMatch.player2_id;
    if (p1 !== null && p2 === null) {
        // Check if the feeder for player 2 is resolved as empty
        // The feeder for player 2 is the odd match in the previous round
        const feederIndex = nextIndex * 2 + 1;
        const feederMatch = await db_1.default.match.findFirst({
            where: {
                tournament_id: tournamentId,
                round,
                match_index: feederIndex
            }
        });
        // If feeder exists and is resolved with no winner (meaning an empty branch), player 1 gets a bye
        if (feederMatch && (feederMatch.status === 'completed' || feederMatch.status === 'bye') && feederMatch.winner_id === null) {
            await db_1.default.match.update({
                where: { id: nextMatch.id },
                data: {
                    winner_id: p1,
                    status: 'bye'
                }
            });
            // Recursively advance
            await advancePlayer(tournamentId, nextRound, nextIndex, p1);
        }
    }
    else if (p1 === null && p2 !== null) {
        // Check if feeder for player 1 is resolved as empty (even match index)
        const feederIndex = nextIndex * 2;
        const feederMatch = await db_1.default.match.findFirst({
            where: {
                tournament_id: tournamentId,
                round,
                match_index: feederIndex
            }
        });
        if (feederMatch && (feederMatch.status === 'completed' || feederMatch.status === 'bye') && feederMatch.winner_id === null) {
            await db_1.default.match.update({
                where: { id: nextMatch.id },
                data: {
                    winner_id: p2,
                    status: 'bye'
                }
            });
            // Recursively advance
            await advancePlayer(tournamentId, nextRound, nextIndex, p2);
        }
    }
}
// POST /matches/:id/result - Set winner (Organizer/Admin only)
router.post('/:id/result', auth_1.authenticate, (0, auth_1.requireRole)(['organizer', 'admin']), async (req, res) => {
    try {
        const matchId = Number(req.params.id);
        const { winner_id } = req.body;
        const userId = req.user.id;
        const userRole = req.user.role;
        if (isNaN(matchId)) {
            return res.status(400).json({ error: 'Nieprawidłowe ID meczu.' });
        }
        if (!winner_id) {
            return res.status(400).json({ error: 'ID zwycięzcy jest wymagane.' });
        }
        const winnerIdNum = Number(winner_id);
        // Fetch match details
        const match = await db_1.default.match.findUnique({
            where: { id: matchId },
            include: {
                tournament: true
            }
        });
        if (!match) {
            return res.status(404).json({ error: 'Nie znaleziono meczu.' });
        }
        // Verify tournament is active
        if (match.tournament.status !== 'active') {
            return res.status(400).json({ error: 'Mecz może być edytowany tylko w aktywnym turnieju.' });
        }
        // Verify ownership (only creator or admin can update result)
        if (match.tournament.created_by !== userId && userRole !== 'admin') {
            return res.status(403).json({ error: 'Tylko organizator turnieju lub administrator może wpisać wynik.' });
        }
        // Verify winner_id matches one of the players
        if (match.player1_id !== winnerIdNum && match.player2_id !== winnerIdNum) {
            return res.status(400).json({ error: 'Wybrany zwycięzca musi być jednym z uczestników tego meczu.' });
        }
        // Update match
        const updatedMatch = await db_1.default.match.update({
            where: { id: matchId },
            data: {
                winner_id: winnerIdNum,
                status: 'completed'
            }
        });
        // Advance player recursively
        await advancePlayer(match.tournament_id, match.round, match.match_index, winnerIdNum);
        return res.json({
            message: 'Wynik został pomyślnie wpisany.',
            match: updatedMatch
        });
    }
    catch (error) {
        console.error('Błąd wpisywania wyniku meczu:', error);
        return res.status(500).json({ error: 'Wystąpił błąd serwera podczas zapisywania wyniku meczu.' });
    }
});
exports.default = router;
