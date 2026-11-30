<?php

function show_status() {
    // EL: Ενημερώνει την κατάσταση του παιχνιδιού και τη στέλνει ως JSON.
    // EN: Updates the game status and sends it as JSON.
    global $mysqli;

    expire_players();
    expire_game();
    update_game_status();
	
	$sql = 'select * from game_status';
	$st = $mysqli->prepare($sql);

	$st->execute();
	$res = $st->get_result();

	header('Content-type: application/json');
	print json_encode($res->fetch_all(MYSQLI_ASSOC), JSON_PRETTY_PRINT);
}

function expire_players(): void {
    // EL: Ελευθερώνει τις θέσεις παικτών που έμειναν αδρανείς για πάνω από πέντε λεπτά.
    // EN: Frees slots held by players who have been inactive for more than five minutes.
    global $mysqli;

    $mysqli->query("UPDATE players SET username = NULL, token = NULL
        WHERE username IS NOT NULL
          AND (last_action IS NULL OR last_action < NOW() - INTERVAL 5 MINUTE)");
}

function expire_game(): void {
    // EL: Λήγει το παιχνίδι όταν και οι δύο θέσεις είναι κενές και η κατάσταση δεν έχει αλλάξει για πάνω από πέντε λεπτά.
    // EN: Aborts the game when both slots are empty and its state has not changed for more than five minutes.
    global $mysqli;

    $mysqli->query("UPDATE game_status SET status = 'aborted', p_turn = NULL, result = NULL
        WHERE status IN ('initialized', 'started')
          AND last_change < NOW() - INTERVAL 5 MINUTE
          AND (
              SELECT COUNT(*) FROM players WHERE username IS NULL
          ) = 2");
}

function update_game_status(): void {
    // EL: Ορίζει την κατάσταση από τις κατειλημμένες θέσεις και διατηρεί τη σειρά όσο το παιχνίδι τρέχει.
    // EN: Sets the status from the occupied slots and keeps the current turn while the game is running.
    global $mysqli;

    $players = (int) $mysqli->query('SELECT COUNT(*) FROM players WHERE username IS NOT NULL')->fetch_row()[0];
    $current = $mysqli->query('SELECT status, p_turn FROM game_status')->fetch_assoc();

    if ($players === 0 && in_array($current['status'], ['initialized', 'started', 'aborted'], true)) {
        // EL: Η expire_game() κρίνει πότε λήγει ένα παιχνίδι χωρίς παίκτες.
        // EN: expire_game() decides when a game with no players expires.
        return;
    }

    $game_statuses = ['not active', 'initialized', 'started'];
    $status = $game_statuses[$players];
    $turn = null;
    if ($status === 'started') {
        $turn = $current['status'] === 'started' ? ($current['p_turn'] ?? 'W') : 'W';
    }

    if ($status !== $current['status'] || $turn !== $current['p_turn']) {
        $statement = $mysqli->prepare('UPDATE game_status SET status = ?, p_turn = ?, result = NULL');
        $statement->bind_param('ss', $status, $turn);
        $statement->execute();
    }
}

function read_status(): array {
    // EL: Διαβάζει την τρέχουσα κατάσταση για τους ελέγχους της κίνησης.
    // EN: Reads the current game state for move validation.
    global $mysqli;

    return $mysqli->query('SELECT * FROM game_status')->fetch_assoc() ?? [];
}
