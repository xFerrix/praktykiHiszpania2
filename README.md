# System Zarządzania Turniejami 1v1 - Instrukcja Uruchomienia

Aplikacja do zarządzania turniejami 1v1 (np. Warhammer, Pokémon TCG, Magic: The Gathering) z automatycznym generowaniem drabinek w formacie Single Elimination i panelem administracyjnym w stylu Notion / Linear.

## Wymagania wstępne
1. **Node.js** zainstalowany lokalnie.
2. **XAMPP** z włączonymi modułami **Apache** oraz **MySQL**.

---

## Krok 1: Przygotowanie Bazy Danych (MySQL w XAMPP)

1. Otwórz panel kontrolny **XAMPP** i upewnij się, że **MySQL** jest uruchomiony (domyślnie na porcie `3306`).
2. Otwórz przeglądarkę i wejdź do panelu **phpMyAdmin**: `http://localhost/phpmyadmin/`.
3. Utwórz nową pustą bazę danych o nazwie: `tournament_manager` (z kodowaniem np. `utf8mb4_unicode_ci`).
4. Kliknij na nowo utworzoną bazę `tournament_manager`, przejdź do zakładki **SQL** i zaimportuj strukturę z pliku `schema.sql` oraz dane demonstracyjne z pliku `seed.sql` (możesz też uruchomić je bezpośrednio z konsoli MySQL lub przekopiować ich treść do okna SQL w phpMyAdmin).

*Alternatywnie, jeśli posiadasz klienta CLI MySQL w ścieżce systemowej, możesz wykonać w głównym katalogu projektu:*
```bash
mysql -u root -e "CREATE DATABASE IF NOT EXISTS tournament_manager;"
mysql -u root tournament_manager < schema.sql
mysql -u root tournament_manager < seed.sql
```

---

## Krok 2: Uruchomienie Backend (Node.js + Express)

1. Przejdź do folderu `backend`:
   ```bash
   cd backend
   ```
2. Jeśli jeszcze tego nie zrobiono, zainstaluj zależności:
   ```bash
   npm install
   ```
3. Wygeneruj klienta Prisma ORM (aby zmapować bazę danych MySQL):
   ```bash
   npx prisma generate
   ```
4. Uruchom serwer w trybie deweloperskim:
   ```bash
   npm run dev
   ```
   Serwer backendowy powinien uruchomić się na porcie `5000` (URL: `http://localhost:5000`).

---

## Krok 3: Uruchomienie Frontend (Vite + React)

1. Otwórz nowe okno terminala w głównym katalogu projektu.
2. Przejdź do folderu `frontend`:
   ```bash
   cd frontend
   ```
3. Jeśli jeszcze tego nie zrobiono, zainstaluj zależności:
   ```bash
   npm install
   ```
4. Uruchom serwer deweloperski Vite:
   ```bash
   npm run dev
   ```
   Aplikacja frontendowa uruchomi się i wyświetli adres w konsoli (zazwyczaj `http://localhost:3000`). Wejdź na ten adres w przeglądarce.

---

## Dane logowania do kont testowych (Hasło: `password123`)

Wszystkie konta testowe zostały utworzone za pomocą skryptu `seed.sql` z hasłem `password123`:

| Rola | E-mail | Nazwa Użytkownika | Zastosowanie |
| :--- | :--- | :--- | :--- |
| **Organizator** | `organizer@example.com` | `TournamentBoss` | Zarządzanie turniejami, tworzenie drabinek, wpisywanie wyników. |
| **Administrator** | `admin@example.com` | `SiteAdmin` | Pełne uprawnienia do każdego turnieju i meczu. |
| **Gracz 1** | `tomek@example.com` | `TomekMTG` | Zapisywanie się / wypisywanie z turniejów. |
| **Gracz 2** | `ania@example.com` | `AniaPoke` | Zapisywanie się / wypisywanie z turniejów. |
| **Gracz 3** | `kamil@example.com` | `KamilWarhammer` | Zapisywanie się / wypisywanie z turniejów. |
| **Gracz 4** | `piotr@example.com` | `PiotrTabletop` | Zapisywanie się / wypisywanie z turniejów. |

---

## Funkcjonalności do przetestowania:
1. **Rejestracja i logowanie**: Zarejestruj nowe konto gracza lub zaloguj się jako `TournamentBoss` (organizator).
2. **Przeglądanie i filtrowanie**: Filtruj turnieje na pulpicie głównym według gry (np. Warhammer) lub statusu (zapisy otwarte / w grze / zakończone).
3. **Zapisy**: Zaloguj się jako gracz (np. `tomek@example.com`) i kliknij "Zapisz się" na turniej z otwartymi zapisami.
4. **Tworzenie turnieju**: Zaloguj się jako organizator, kliknij "Utwórz Turniej", uzupełnij formularz i zatwierdź.
5. **Start turnieju**: Jako organizator wejdź w swój nowo utworzony turniej (z co najmniej 2 graczami) i kliknij "Rozpocznij & Wygeneruj Drabinkę". Zobaczysz wygenerowaną drabinkę pojedynczej eliminacji (Single Elimination) z automatycznym rozstawieniem (i obsługą wolnych losów, jeśli liczba graczy nie jest potęgą dwójki).
6. **Wprowadzanie wyników**: W aktywnym turnieju kliknij na dowolny trwający mecz (oznaczony ramką). Pojawi się modal wyboru zwycięzcy. Kliknięcie "Zapisz wynik" automatycznie przeniesie gracza do kolejnej rundy drabinki.
