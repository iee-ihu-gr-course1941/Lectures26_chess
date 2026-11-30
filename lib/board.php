<?php

function show_board() {
    // EL: Διαβάζει τη σκακιέρα από τη βάση και τη στέλνει ως JSON.
    // EN: Reads the board from the database and sends it as JSON.
    global $mysqli;
	
	$sql = 'select * from board';
	$st = $mysqli->prepare($sql);
	$st->execute();
	$res = $st->get_result();
	header('Content-type: application/json');
	print json_encode($res->fetch_all(MYSQLI_ASSOC), JSON_PRETTY_PRINT);
}

function reset_board() {
    // EL: Επαναφέρει τη σκακιέρα, αδειάζει τις θέσεις και στέλνει τη νέα διάταξη ως JSON.
    // EN: Restores the board, clears both player slots, and sends the new position as JSON.
    global $mysqli;

    $mysqli->query('CALL clean_board()');
    $mysqli->query('UPDATE players SET username = NULL, token = NULL, last_action = NULL');
    $mysqli->query("UPDATE game_status SET status = 'not active', p_turn = NULL,
        result = NULL, last_change = NOW()");
    show_board();
}

?>