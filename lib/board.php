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
	// EL: Επαναφέρει την αρχική διάταξη και τη στέλνει ως JSON.
	// EN: Restores the starting position and sends it as JSON.
	global $mysqli;
	
	$sql = 'call clean_board()';
	$mysqli->query($sql);
	show_board();
}

?>