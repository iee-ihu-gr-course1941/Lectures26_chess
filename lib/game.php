<?php

function show_status() {
    // EL: Διαβάζει την κατάσταση του παιχνιδιού από τη βάση και τη στέλνει ως JSON.
    // EN: Reads the game status from the database and sends it as JSON.
    global $mysqli;
	
	$sql = 'select * from game_status';
	$st = $mysqli->prepare($sql);

	$st->execute();
	$res = $st->get_result();

	header('Content-type: application/json');
	print json_encode($res->fetch_all(MYSQLI_ASSOC), JSON_PRETTY_PRINT);
}
?>