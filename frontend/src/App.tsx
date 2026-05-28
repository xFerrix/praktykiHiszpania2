import React, { useState, useEffect } from 'react';
import { 
  Trophy, 
  Calendar, 
  Users, 
  Plus, 
  LogOut, 
  Search, 
  Filter, 
  ChevronRight, 
  Shield, 
  HelpCircle,
  Clock,
  ArrowLeft,
  Lock,
  UserCheck
} from 'lucide-react';

// Interfaces
interface User {
  id: number;
  nickname: string;
  email: string;
  role: string;
}

interface Participant {
  id: number;
  tournament_id: number;
  user_id: number;
  user: {
    id: number;
    nickname: string;
    email: string;
  };
}

interface Match {
  id: number;
  tournament_id: number;
  round: number;
  match_index: number;
  player1_id: number | null;
  player2_id: number | null;
  winner_id: number | null;
  status: string; // 'pending', 'completed', 'bye'
  player1?: { id: number; nickname: string } | null;
  player2?: { id: number; nickname: string } | null;
  winner?: { id: number; nickname: string } | null;
}

interface Tournament {
  id: number;
  name: string;
  game: string;
  description: string | null;
  max_players: number;
  status: string; // 'open', 'active', 'completed'
  date: string;
  created_by: number;
  creator: { id: number; nickname: string };
  tournament_participants: Participant[];
  matches?: Match[];
  _count?: {
    tournament_participants: number;
  };
}

export default function App() {
  // Auth state
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  // Routing state
  const [currentPage, setCurrentPage] = useState<string>('dashboard'); // 'dashboard', 'login', 'register', 'create-tournament', 'tournament-detail'
  const [selectedTournamentId, setSelectedTournamentId] = useState<number | null>(null);

  // Data state
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [currentTournament, setCurrentTournament] = useState<Tournament | null>(null);
  const [loadingTournaments, setLoadingTournaments] = useState<boolean>(false);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);

  // Filter state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [gameFilter, setGameFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  // Form states
  const [loginEmail, setLoginEmail] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [loginError, setLoginError] = useState<string>('');

  const [registerNickname, setRegisterNickname] = useState<string>('');
  const [registerEmail, setRegisterEmail] = useState<string>('');
  const [registerPassword, setRegisterPassword] = useState<string>('');
  const [registerRole, setRegisterRole] = useState<string>('user');
  const [registerError, setRegisterError] = useState<string>('');

  const [newTournamentName, setNewTournamentName] = useState<string>('');
  const [newTournamentGame, setNewTournamentGame] = useState<string>('Warhammer');
  const [newTournamentDesc, setNewTournamentDesc] = useState<string>('');
  const [newTournamentLimit, setNewTournamentLimit] = useState<number>(8);
  const [newTournamentDate, setNewTournamentDate] = useState<string>('');
  const [newTournamentError, setNewTournamentError] = useState<string>('');

  // Modal states
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [matchWinnerId, setMatchWinnerId] = useState<number | null>(null);
  const [matchSubmitting, setMatchSubmitting] = useState<boolean>(false);
  const [matchError, setMatchError] = useState<string>('');

  // API helper
  const apiFetch = async (url: string, options: RequestInit = {}) => {
    const headers = new Headers(options.headers || {});
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(url, { ...options, headers });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Błąd serwera: ${response.status}`);
    }
    return response.json();
  };

  // Check auth session
  useEffect(() => {
    const checkSession = async () => {
      if (!token) {
        setAuthLoading(false);
        return;
      }
      try {
        const user = await apiFetch('/api/auth/me');
        setCurrentUser(user);
      } catch (err) {
        console.error('Session validation failed:', err);
        localStorage.removeItem('token');
        setToken(null);
        setCurrentUser(null);
      } finally {
        setAuthLoading(false);
      }
    };
    checkSession();
  }, [token]);

  // Load tournaments
  const loadTournaments = async () => {
    setLoadingTournaments(true);
    try {
      const url = new URL('/api/tournaments', window.location.origin);
      if (gameFilter) url.searchParams.append('game', gameFilter);
      if (statusFilter) url.searchParams.append('status', statusFilter);
      if (searchQuery) url.searchParams.append('search', searchQuery);

      const data = await apiFetch(url.pathname + url.search);
      setTournaments(data);
    } catch (err) {
      console.error('Failed to load tournaments:', err);
    } finally {
      setLoadingTournaments(false);
    }
  };

  // Reload tournament lists on filter change
  useEffect(() => {
    loadTournaments();
  }, [gameFilter, statusFilter, searchQuery]);

  // Fetch detailed tournament
  const loadTournamentDetail = async (id: number) => {
    setLoadingDetail(true);
    try {
      const data = await apiFetch(`/api/tournaments/${id}`);
      setCurrentTournament(data);
    } catch (err) {
      console.error('Failed to load tournament detail:', err);
      setCurrentPage('dashboard');
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    if (currentPage === 'tournament-detail' && selectedTournamentId) {
      loadTournamentDetail(selectedTournamentId);
    }
  }, [currentPage, selectedTournamentId]);

  // Logout handler
  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setCurrentUser(null);
    setCurrentPage('dashboard');
  };

  // Login handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });
      localStorage.setItem('token', data.token);
      setToken(data.token);
      setCurrentUser(data.user);
      setLoginEmail('');
      setLoginPassword('');
      setCurrentPage('dashboard');
    } catch (err: any) {
      setLoginError(err.message);
    }
  };

  // Register handler
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError('');
    try {
      const data = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          nickname: registerNickname,
          email: registerEmail,
          password: registerPassword,
          role: registerRole
        })
      });
      localStorage.setItem('token', data.token);
      setToken(data.token);
      setCurrentUser(data.user);
      setRegisterNickname('');
      setRegisterEmail('');
      setRegisterPassword('');
      setRegisterRole('user');
      setCurrentPage('dashboard');
    } catch (err: any) {
      setRegisterError(err.message);
    }
  };

  // Create Tournament handler
  const handleCreateTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewTournamentError('');
    try {
      const data = await apiFetch('/api/tournaments', {
        method: 'POST',
        body: JSON.stringify({
          name: newTournamentName,
          game: newTournamentGame,
          description: newTournamentDesc,
          max_players: newTournamentLimit,
          date: newTournamentDate
        })
      });
      setNewTournamentName('');
      setNewTournamentDesc('');
      setNewTournamentLimit(8);
      setNewTournamentDate('');
      setSelectedTournamentId(data.id);
      setCurrentPage('tournament-detail');
      loadTournaments();
    } catch (err: any) {
      setNewTournamentError(err.message);
    }
  };

  // Join Tournament
  const handleJoinTournament = async () => {
    if (!currentTournament) return;
    try {
      await apiFetch(`/api/tournaments/${currentTournament.id}/join`, { method: 'POST' });
      loadTournamentDetail(currentTournament.id);
      loadTournaments();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Leave Tournament
  const handleLeaveTournament = async () => {
    if (!currentTournament) return;
    try {
      await apiFetch(`/api/tournaments/${currentTournament.id}/leave`, { method: 'POST' });
      loadTournamentDetail(currentTournament.id);
      loadTournaments();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Generate Bracket
  const handleGenerateBracket = async () => {
    if (!currentTournament) return;
    if (confirm('Czy na pewno chcesz wystartować turniej i wygenerować drabinkę? Liczba uczestników zostanie zablokowana.')) {
      try {
        await apiFetch(`/api/tournaments/${currentTournament.id}/bracket/generate`, { method: 'POST' });
        loadTournamentDetail(currentTournament.id);
        loadTournaments();
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  // Delete Tournament
  const handleDeleteTournament = async () => {
    if (!currentTournament) return;
    if (confirm('Czy na pewno chcesz trwale usunąć ten turniej?')) {
      try {
        await apiFetch(`/api/tournaments/${currentTournament.id}`, { method: 'DELETE' });
        setCurrentPage('dashboard');
        loadTournaments();
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  // Set Match Winner
  const handleSetMatchResult = async () => {
    if (!selectedMatch || !matchWinnerId) return;
    setMatchSubmitting(true);
    setMatchError('');
    try {
      await apiFetch(`/api/matches/${selectedMatch.id}/result`, {
        method: 'POST',
        body: JSON.stringify({ winner_id: matchWinnerId })
      });
      setSelectedMatch(null);
      setMatchWinnerId(null);
      if (currentTournament) {
        loadTournamentDetail(currentTournament.id);
      }
    } catch (err: any) {
      setMatchError(err.message);
    } finally {
      setMatchSubmitting(false);
    }
  };

  // Navigation utilities
  const navigateToDetail = (id: number) => {
    setSelectedTournamentId(id);
    setCurrentPage('tournament-detail');
  };

  // Translation helpers
  const translateStatus = (status: string) => {
    switch (status) {
      case 'open': return 'Zapisy otwarte';
      case 'active': return 'W trakcie';
      case 'completed': return 'Zakończony';
      default: return status;
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'open': return 'badge-open';
      case 'active': return 'badge-active';
      case 'completed': return 'badge-completed';
      default: return '';
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleString('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Auth guard wrapper
  const isOrganizerOrAdmin = currentUser && (currentUser.role === 'organizer' || currentUser.role === 'admin');
  const isTournamentCreator = currentTournament && currentUser && (currentTournament.created_by === currentUser.id || currentUser.role === 'admin');

  return (
    <div className="app-container">
      {/* Navbar */}
      <header className="navbar">
        <div className="nav-brand" onClick={() => setCurrentPage('dashboard')}>
          <Trophy size={18} strokeWidth={2.5} />
          <span>Tournament Board</span>
        </div>
        
        <nav className="nav-links">
          <span className="nav-link" onClick={() => setCurrentPage('dashboard')}>Turnieje</span>
          
          {currentUser ? (
            <div className="nav-user">
              {currentUser.role !== 'user' && (
                <span className="badge badge-active" style={{ fontSize: '11px', textTransform: 'capitalize' }}>
                  <Shield size={10} />
                  {currentUser.role === 'admin' ? 'Administrator' : 'Organizator'}
                </span>
              )}
              <span style={{ fontWeight: 500 }}>{currentUser.nickname}</span>
              <button className="btn btn-sm btn-danger" onClick={handleLogout} title="Wyloguj się">
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn btn-sm" onClick={() => setCurrentPage('login')}>Zaloguj się</button>
              <button className="btn btn-sm btn-primary" onClick={() => setCurrentPage('register')}>Zarejestruj się</button>
            </div>
          )}
        </nav>
      </header>

      {/* Main Container */}
      <main className="main-content">
        {authLoading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
            <p>Wczytywanie sesji użytkownika...</p>
          </div>
        ) : (
          <>
            {/* 1. LOGIN PAGE */}
            {currentPage === 'login' && (
              <div className="form-container card">
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                  <Lock size={32} style={{ color: 'var(--text-secondary)', marginBottom: '8px' }} />
                  <h2>Zaloguj się</h2>
                  <p>Zarządzaj swoimi turniejami i sprawdzaj drabinki</p>
                </div>

                <form onSubmit={handleLogin}>
                  <div className="form-group">
                    <label className="form-label">E-mail</label>
                    <input 
                      type="email" 
                      className="form-input" 
                      required 
                      value={loginEmail}
                      onChange={e => setLoginEmail(e.target.value)}
                      placeholder="nazwa@example.com"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Hasło</label>
                    <input 
                      type="password" 
                      className="form-input" 
                      required 
                      value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                  </div>

                  {loginError && <div className="form-error" style={{ marginBottom: '12px' }}>{loginError}</div>}

                  <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }}>
                    Zaloguj się
                  </button>

                  <div style={{ textAlign: 'center', marginTop: '16px' }}>
                    <p style={{ fontSize: '13px' }}>
                      Nie masz konta?{' '}
                      <span 
                        style={{ color: 'var(--blue)', cursor: 'pointer', fontWeight: 500 }}
                        onClick={() => setCurrentPage('register')}
                      >
                        Zarejestruj się
                      </span>
                    </p>
                  </div>
                </form>
              </div>
            )}

            {/* 2. REGISTER PAGE */}
            {currentPage === 'register' && (
              <div className="form-container card">
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                  <UserCheck size={32} style={{ color: 'var(--text-secondary)', marginBottom: '8px' }} />
                  <h2>Stwórz konto</h2>
                  <p>Dołącz do turniejów karcianych i planszowych 1v1</p>
                </div>

                <form onSubmit={handleRegister}>
                  <div className="form-group">
                    <label className="form-label">Nazwa użytkownika (pseudonim)</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      required 
                      value={registerNickname}
                      onChange={e => setRegisterNickname(e.target.value)}
                      placeholder="np. TomekMTG"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Adres e-mail</label>
                    <input 
                      type="email" 
                      className="form-input" 
                      required 
                      value={registerEmail}
                      onChange={e => setRegisterEmail(e.target.value)}
                      placeholder="twoj.email@example.com"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Hasło</label>
                    <input 
                      type="password" 
                      className="form-input" 
                      required 
                      value={registerPassword}
                      onChange={e => setRegisterPassword(e.target.value)}
                      placeholder="min. 6 znaków"
                      minLength={6}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Rola konta</label>
                    <select 
                      className="filter-select" 
                      value={registerRole}
                      onChange={e => setRegisterRole(e.target.value)}
                      style={{ width: '100%' }}
                    >
                      <option value="user">Gracz (Uczestnik)</option>
                      <option value="organizer">Organizator turniejów</option>
                    </select>
                  </div>

                  {registerError && <div className="form-error" style={{ marginBottom: '12px' }}>{registerError}</div>}

                  <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }}>
                    Zarejestruj się
                  </button>

                  <div style={{ textAlign: 'center', marginTop: '16px' }}>
                    <p style={{ fontSize: '13px' }}>
                      Masz już konto?{' '}
                      <span 
                        style={{ color: 'var(--blue)', cursor: 'pointer', fontWeight: 500 }}
                        onClick={() => setCurrentPage('login')}
                      >
                        Zaloguj się
                      </span>
                    </p>
                  </div>
                </form>
              </div>
            )}

            {/* 3. CREATE TOURNAMENT PAGE */}
            {currentPage === 'create-tournament' && (
              <div className="form-container card" style={{ maxWidth: '500px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
                  <button className="btn btn-sm" onClick={() => setCurrentPage('dashboard')}>
                    <ArrowLeft size={14} />
                  </button>
                  <h2 style={{ marginBottom: 0 }}>Nowy turniej 1v1</h2>
                </div>

                <form onSubmit={handleCreateTournament}>
                  <div className="form-group">
                    <label className="form-label">Nazwa turnieju</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      required 
                      value={newTournamentName}
                      onChange={e => setNewTournamentName(e.target.value)}
                      placeholder="np. Pokémon Standard Spring Cup 2026"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Gra planszowa / karciana</label>
                    <select 
                      className="filter-select"
                      value={newTournamentGame}
                      onChange={e => setNewTournamentGame(e.target.value)}
                      style={{ width: '100%' }}
                    >
                      <option value="Warhammer">Warhammer</option>
                      <option value="Pokémon TCG">Pokémon TCG</option>
                      <option value="Magic: The Gathering">Magic: The Gathering</option>
                      <option value="Inna gra 1v1">Inna gra 1v1</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Opis i zasady</label>
                    <textarea 
                      className="form-input" 
                      rows={4}
                      value={newTournamentDesc}
                      onChange={e => setNewTournamentDesc(e.target.value)}
                      placeholder="Zasady, nagrody, format, punktacja..."
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Maksymalna liczba graczy (limit)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      required 
                      min={2}
                      max={128}
                      value={newTournamentLimit}
                      onChange={e => setNewTournamentLimit(Number(e.target.value))}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Data i godzina rozpoczęcia</label>
                    <input 
                      type="datetime-local" 
                      className="form-input" 
                      required 
                      value={newTournamentDate}
                      onChange={e => setNewTournamentDate(e.target.value)}
                    />
                  </div>

                  {newTournamentError && <div className="form-error" style={{ marginBottom: '12px' }}>{newTournamentError}</div>}

                  <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                    <button type="button" className="btn" style={{ flex: 1 }} onClick={() => setCurrentPage('dashboard')}>
                      Anuluj
                    </button>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                      Stwórz turniej
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* 4. DASHBOARD PAGE (TOURNAMENT LIST) */}
            {currentPage === 'dashboard' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                  <div>
                    <h1>Zarządzanie Turniejami 1v1</h1>
                    <p>Zapisz się do rozgrywek lub stwórz i poprowadź własną drabinkę turniejową.</p>
                  </div>
                  {isOrganizerOrAdmin && (
                    <button className="btn btn-primary" onClick={() => setCurrentPage('create-tournament')}>
                      <Plus size={16} />
                      Utwórz Turniej
                    </button>
                  )}
                </div>

                {/* Filters */}
                <div className="filters-bar card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '240px', position: 'relative' }}>
                    <Search size={16} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)' }} />
                    <input 
                      type="text" 
                      className="form-input search-input" 
                      style={{ paddingLeft: '36px' }}
                      placeholder="Szukaj turnieju po nazwie..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Filter size={14} style={{ color: 'var(--text-secondary)' }} />
                      <select 
                        className="filter-select"
                        value={gameFilter}
                        onChange={e => setGameFilter(e.target.value)}
                      >
                        <option value="">Wszystkie gry</option>
                        <option value="Warhammer">Warhammer</option>
                        <option value="Pokémon TCG">Pokémon TCG</option>
                        <option value="Magic: The Gathering">Magic: The Gathering</option>
                        <option value="Inna gra 1v1">Inna gra 1v1</option>
                      </select>
                    </div>

                    <select 
                      className="filter-select"
                      value={statusFilter}
                      onChange={e => setStatusFilter(e.target.value)}
                    >
                      <option value="">Wszystkie statusy</option>
                      <option value="open">Owarte zapisy</option>
                      <option value="active">W grze (Aktywne)</option>
                      <option value="completed">Zakończone</option>
                    </select>
                  </div>
                </div>

                {/* Tournaments Grid */}
                {loadingTournaments ? (
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
                    <p>Wczytywanie turniejów...</p>
                  </div>
                ) : tournaments.length === 0 ? (
                  <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}>
                    <HelpCircle size={32} style={{ color: 'var(--text-muted)', marginBottom: '12px' }} />
                    <p style={{ fontWeight: 500, fontSize: '15px' }}>Brak turniejów spełniających kryteria</p>
                    <p>Spróbuj zmienić filtry lub załóż nowy turniej.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-3">
                    {tournaments.map(t => {
                      const participantCount = t._count?.tournament_participants || t.tournament_participants?.length || 0;
                      return (
                        <div 
                          key={t.id} 
                          className="card card-hover" 
                          style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                          onClick={() => navigateToDetail(t.id)}
                        >
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                              <span className={`badge ${getStatusBadgeClass(t.status)}`}>
                                <span className="badge-dot" />
                                {translateStatus(t.status)}
                              </span>
                              <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', background: 'var(--primary-light)', padding: '2px 8px', borderRadius: '4px' }}>
                                {t.game}
                              </span>
                            </div>
                            
                            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px', lineHeight: 1.3 }}>
                              {t.name}
                            </h3>
                            
                            {t.description && (
                              <p style={{ 
                                display: '-webkit-box', 
                                WebkitLineClamp: 2, 
                                WebkitBoxOrient: 'vertical', 
                                overflow: 'hidden', 
                                textOverflow: 'ellipsis',
                                marginBottom: '16px',
                                fontSize: '13px'
                              }}>
                                {t.description}
                              </p>
                            )}
                          </div>

                          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px', marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                              <Calendar size={14} />
                              <span>{formatDate(t.date)}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-secondary)' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Users size={14} />
                                <span>Uczestnicy: {participantCount} / {t.max_players}</span>
                              </div>
                              <ChevronRight size={14} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 5. TOURNAMENT DETAIL PAGE */}
            {currentPage === 'tournament-detail' && (
              <div>
                {/* Back and actions header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                  <button className="btn" onClick={() => setCurrentPage('dashboard')}>
                    <ArrowLeft size={14} />
                    Powrót do listy
                  </button>

                  <div style={{ display: 'flex', gap: '12px' }}>
                    {isTournamentCreator && (
                      <>
                        {currentTournament?.status === 'open' && (
                          <button 
                            className="btn btn-primary" 
                            onClick={handleGenerateBracket}
                            disabled={!currentTournament || currentTournament.tournament_participants.length < 2}
                          >
                            Rozpocznij & Wygeneruj Drabinkę
                          </button>
                        )}
                        <button className="btn btn-danger" onClick={handleDeleteTournament}>
                          Usuń Turniej
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {loadingDetail || !currentTournament ? (
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
                    <p>Wczytywanie szczegółów turnieju...</p>
                  </div>
                ) : (
                  <div className="tournament-grid">
                    {/* Left Sidebar: Details and Players */}
                    <div className="detail-sidebar">
                      <div className="card">
                        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                          <span className={`badge ${getStatusBadgeClass(currentTournament.status)}`}>
                            <span className="badge-dot" />
                            {translateStatus(currentTournament.status)}
                          </span>
                          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', background: 'var(--primary-light)', padding: '2px 8px', borderRadius: '4px' }}>
                            {currentTournament.game}
                          </span>
                        </div>

                        <h1 style={{ fontSize: '20px', marginBottom: '12px' }}>{currentTournament.name}</h1>
                        
                        <p style={{ marginBottom: '16px', fontSize: '13px', whiteSpace: 'pre-line' }}>
                          {currentTournament.description || 'Brak opisu dla tego turnieju.'}
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid var(--border)', paddingTop: '16px', fontSize: '13px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>Termin startu:</span>
                            <span style={{ fontWeight: 500 }}>{formatDate(currentTournament.date)}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>Organizator:</span>
                            <span style={{ fontWeight: 500 }}>{currentTournament.creator.nickname}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>Limit graczy:</span>
                            <span style={{ fontWeight: 500 }}>{currentTournament.max_players}</span>
                          </div>
                        </div>

                        {/* Join / Leave Actions */}
                        {currentUser ? (
                          <div style={{ marginTop: '20px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                            {currentTournament.status === 'open' ? (
                              currentTournament.tournament_participants.some(p => p.user_id === currentUser.id) ? (
                                <button className="btn btn-danger" style={{ width: '100%' }} onClick={handleLeaveTournament}>
                                  Wypisz się z turnieju
                                </button>
                              ) : (
                                <button 
                                  className="btn btn-primary" 
                                  style={{ width: '100%' }} 
                                  onClick={handleJoinTournament}
                                  disabled={currentTournament.tournament_participants.length >= currentTournament.max_players}
                                >
                                  Zapisz się na turniej
                                </button>
                              )
                            ) : (
                              <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                                Zapisy zakończone (turniej wystartował)
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="card" style={{ marginTop: '20px', padding: '12px', background: 'var(--primary-light)', border: 'none', textAlign: 'center' }}>
                            <p style={{ fontSize: '12px', marginBottom: '8px' }}>Zaloguj się, aby zapisać się na turniej.</p>
                            <button className="btn btn-sm btn-primary" onClick={() => setCurrentPage('login')}>Zaloguj się</button>
                          </div>
                        )}
                      </div>

                      {/* Participants list */}
                      <div className="card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <h3 style={{ fontSize: '14px', fontWeight: 600, margin: 0 }}>
                            Uczestnicy ({currentTournament.tournament_participants.length})
                          </h3>
                        </div>

                        {currentTournament.tournament_participants.length === 0 ? (
                          <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Brak zapisanych graczy.</p>
                        ) : (
                          <div className="participant-list">
                            {currentTournament.tournament_participants.map(p => (
                              <div key={p.id} className="participant-item">
                                <span className="participant-nickname">{p.user.nickname}</span>
                                <span className="participant-role">
                                  {p.user_id === currentTournament.created_by ? 'organizator' : 'gracz'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Main: Bracket view */}
                    <div className="detail-main">
                      <h2>Drabinka turniejowa</h2>

                      {currentTournament.status === 'open' ? (
                        <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
                          <Clock size={32} style={{ color: 'var(--text-muted)', marginBottom: '12px' }} />
                          <p style={{ fontWeight: 500 }}>Turniej jeszcze się nie rozpoczął.</p>
                          <p style={{ fontSize: '13px' }}>Drabinka zostanie wygenerowana po zamknięciu zapisów i wystartowaniu turnieju.</p>
                          
                          {isTournamentCreator && (
                            <div style={{ marginTop: '20px' }}>
                              {currentTournament.tournament_participants.length < 2 ? (
                                <p style={{ fontSize: '12px', color: 'var(--danger)' }}>Potrzeba co najmniej 2 graczy, by rozpocząć.</p>
                              ) : (
                                <button className="btn btn-primary" onClick={handleGenerateBracket}>
                                  Generuj drabinkę teraz
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      ) : !currentTournament.matches || currentTournament.matches.length === 0 ? (
                        <p>Wystąpił błąd: brak meczów w bazie danych.</p>
                      ) : (
                        <div className="bracket-scroll-container">
                          <BracketTree 
                            matches={currentTournament.matches} 
                            isOrganizer={isTournamentCreator || false}
                            onMatchClick={(match) => {
                              if (isTournamentCreator && currentTournament.status === 'active' && match.status === 'pending') {
                                setSelectedMatch(match);
                                setMatchWinnerId(match.player1_id); // default selection
                              }
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Match Result Setting Modal */}
      {selectedMatch && (
        <div className="modal-overlay">
          <div className="modal">
            <h3 className="modal-title">Wprowadź wynik meczu</h3>
            <p style={{ fontSize: '13px', marginBottom: '16px' }}>
              Wybierz zwycięzcę meczu w rundzie {selectedMatch.round}. Zwycięzca przejdzie automatycznie do kolejnej rundy.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div 
                className={`participant-item ${matchWinnerId === selectedMatch.player1_id ? 'winner' : ''}`}
                style={{ 
                  cursor: 'pointer', 
                  border: matchWinnerId === selectedMatch.player1_id ? '1px solid var(--success)' : '1px solid var(--border)',
                  backgroundColor: matchWinnerId === selectedMatch.player1_id ? 'var(--success-light)' : 'var(--bg-sidebar)'
                }}
                onClick={() => setMatchWinnerId(selectedMatch.player1_id)}
              >
                <span style={{ fontWeight: 600 }}>{selectedMatch.player1?.nickname || 'Gracz 1'}</span>
                <span>Zwycięzca</span>
              </div>

              <div 
                className={`participant-item ${matchWinnerId === selectedMatch.player2_id ? 'winner' : ''}`}
                style={{ 
                  cursor: 'pointer', 
                  border: matchWinnerId === selectedMatch.player2_id ? '1px solid var(--success)' : '1px solid var(--border)',
                  backgroundColor: matchWinnerId === selectedMatch.player2_id ? 'var(--success-light)' : 'var(--bg-sidebar)'
                }}
                onClick={() => setMatchWinnerId(selectedMatch.player2_id)}
              >
                <span style={{ fontWeight: 600 }}>{selectedMatch.player2?.nickname || 'Gracz 2'}</span>
                <span>Zwycięzca</span>
              </div>
            </div>

            {matchError && <div className="form-error" style={{ marginTop: '12px' }}>{matchError}</div>}

            <div className="modal-actions">
              <button className="btn" onClick={() => { setSelectedMatch(null); setMatchWinnerId(null); }} disabled={matchSubmitting}>
                Anuluj
              </button>
              <button className="btn btn-primary" onClick={handleSetMatchResult} disabled={matchSubmitting || !matchWinnerId}>
                {matchSubmitting ? 'Zapisywanie...' : 'Zapisz wynik'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Subcomponent: Bracket tree visualizer (Challonge-style layout)
interface BracketTreeProps {
  matches: Match[];
  isOrganizer: boolean;
  onMatchClick: (match: Match) => void;
}

function BracketTree({ matches, isOrganizer, onMatchClick }: BracketTreeProps) {
  // Find max round number
  const rounds = Array.from(new Set(matches.map(m => m.round))).sort((a, b) => a - b);
  const K = rounds.length;

  // Group matches by round
  const matchesByRound: { [key: number]: Match[] } = {};
  for (const m of matches) {
    if (!matchesByRound[m.round]) {
      matchesByRound[m.round] = [];
    }
    matchesByRound[m.round].push(m);
  }

  // Helper to determine round label
  const getRoundLabel = (r: number, maxRound: number) => {
    if (r === maxRound) return 'Finał';
    if (r === maxRound - 1 && maxRound > 1) return 'Półfinał';
    return `Runda ${r}`;
  };

  return (
    <div className="bracket-container">
      {rounds.map(r => {
        const roundMatches = matchesByRound[r] || [];
        // Dynamically adjust spacing of matches per round column
        // Round 1 matches are tight. Round 2 has twice the vertical spacing, etc.
        // We can do this beautifully by specifying justify-content: space-around on the round column
        return (
          <div key={r} className="bracket-round">
            <div className="bracket-round-title">{getRoundLabel(r, K)}</div>
            
            {roundMatches.map(m => {
              const isMatchPending = m.status === 'pending';
              const canClick = isOrganizer && isMatchPending && m.player1_id !== null && m.player2_id !== null;

              return (
                <div 
                  key={m.id} 
                  className="bracket-match"
                  style={{ 
                    cursor: canClick ? 'pointer' : 'default',
                    border: canClick ? '1px dashed var(--blue)' : '1px solid var(--border)'
                  }}
                  onClick={() => canClick && onMatchClick(m)}
                >
                  <div className="bracket-match-info">
                    <span>Mecz #{m.match_index + 1}</span>
                    <span>
                      {m.status === 'bye' ? 'Wolny los' : (m.status === 'completed' ? 'Zakończony' : 'W grze')}
                    </span>
                  </div>

                  {/* Player 1 Row */}
                  <div className={`bracket-player-row 
                    ${m.winner_id === m.player1_id && m.winner_id !== null ? 'winner' : ''} 
                    ${m.winner_id !== null && m.winner_id !== m.player1_id ? 'loser' : ''}
                  `}>
                    <span className="bracket-player-name">
                      {m.player1 ? m.player1.nickname : (m.player1_id ? `Gracz #${m.player1_id}` : '???')}
                    </span>
                    {m.winner_id === m.player1_id && m.winner_id !== null && (
                      <span className="bracket-player-score">W</span>
                    )}
                  </div>

                  <div className="bracket-divider" />

                  {/* Player 2 Row */}
                  <div className={`bracket-player-row 
                    ${m.winner_id === m.player2_id && m.winner_id !== null ? 'winner' : ''} 
                    ${m.winner_id !== null && m.winner_id !== m.player2_id ? 'loser' : ''}
                  `}>
                    <span className="bracket-player-name">
                      {m.status === 'bye' && m.player2_id === null ? 'Wolny los' : (m.player2 ? m.player2.nickname : (m.player2_id ? `Gracz #${m.player2_id}` : '???'))}
                    </span>
                    {m.winner_id === m.player2_id && m.winner_id !== null && (
                      <span className="bracket-player-score">W</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
