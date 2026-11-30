<?php

function move_piece($x, $y, $x2, $y2, $token): void {
    // EL: Ελέγχει τον παίκτη, τη σειρά και τον προορισμό πριν εκτελέσει την κίνηση.
    // EN: Checks the player, turn, and destination before playing the move.
    if ($token === null || $token === '') {
        move_error('Token is not set.');
        return;
    }

    expire_players();
    expire_game();
    update_game_status();

    $color = current_color($token);
    if ($color === null) {
        move_error('You are not a player of this game.');
        return;
    }

    $status = read_status();
    if (($status['status'] ?? null) !== 'started') {
        move_error('Game is not in action.');
        return;
    }
    if ($status['p_turn'] !== $color) {
        move_error('It is not your turn.');
        return;
    }

    if (!is_board_coordinate($x2) || !is_board_coordinate($y2)) {
        move_error('Destination coordinates must be between 1 and 8.');
        return;
    }

    $original_board = read_board();
    $board = convert_board($original_board);
    if (add_valid_moves_to_piece($board, $color, $x, $y) === 0) {
        move_error('This piece cannot move.');
        return;
    }

    foreach ($board[$x][$y]['moves'] as $move) {
        if ((int) $x2 === $move['x'] && (int) $y2 === $move['y']) {
            do_move($x, $y, $x2, $y2);
            touch_player($token);
            show_board();
            return;
        }
    }

    move_error('This move is illegal.');
}

function is_board_coordinate($coordinate): bool {
    // EL: Δέχεται έναν ακέραιο ή ένα ψηφίο από 1 έως 8.
    // EN: Accepts an integer or a single digit from 1 to 8.
    return (is_int($coordinate) || is_string($coordinate))
        && preg_match('/^[1-8]$/D', (string) $coordinate) === 1;
}

function move_error(string $message): void {
    // EL: Επιστρέφει μήνυμα για αποτυχημένη κίνηση ως JSON.
    // EN: Returns a move error as JSON.
    header('Content-Type: application/json; charset=UTF-8');
    http_response_code(400);
    echo json_encode(['errormesg' => $message]);
}

function do_move($x, $y, $x2, $y2): void {
    // EL: Καλεί τη διαδικασία της βάσης που ενημερώνει τη σκακιέρα και τη σειρά.
    // EN: Calls the stored procedure that updates the board and turn.
    global $mysqli;

    $statement = $mysqli->prepare('CALL move_piece(?, ?, ?, ?)');
    $statement->bind_param('iiii', $x, $y, $x2, $y2);
    $statement->execute();
    $statement->close();
}

function show_piece($x, $y): void {
    // EL: Επιστρέφει τα δεδομένα ενός τετραγώνου ως πίνακα JSON.
    // EN: Returns the data for one square as a JSON array.
    global $mysqli;

    $statement = $mysqli->prepare('SELECT * FROM board WHERE x = ? AND y = ?');
    $statement->bind_param('ii', $x, $y);
    $statement->execute();

    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode($statement->get_result()->fetch_all(MYSQLI_ASSOC), JSON_PRETTY_PRINT);
}

function show_board($token = null): void {
    // EL: Επιλέγει την κοινή ή την εμπλουτισμένη σκακιέρα ανάλογα με το token.
    // EN: Selects the public or player-specific board based on the token.
    $color = current_color($token);
    if ($color !== null) {
        show_board_by_player($color);
        return;
    }

    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode(read_board(), JSON_PRETTY_PRINT);
}

function show_board_by_player(string $color): void {
    // EL: Προσθέτει διαθέσιμες κινήσεις μόνο στη σειρά του παίκτη.
    // EN: Adds available moves only on the player's turn.
    $original_board = read_board();
    $status = read_status();

    if (($status['status'] ?? null) === 'started' && $status['p_turn'] === $color) {
        $board = convert_board($original_board);
        add_valid_moves_to_board($board, $color);
    }

    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode($original_board, JSON_PRETTY_PRINT);
}

function read_board(): array {
    // EL: Διαβάζει τις εγγραφές της σκακιέρας από τη βάση.
    // EN: Reads the board rows from the database.
    global $mysqli;

    return $mysqli->query('SELECT * FROM board')->fetch_all(MYSQLI_ASSOC);
}

function add_valid_moves_to_board(&$board,$b) {
	// EL: Προσθέτει τις δυνατές κινήσεις στα κομμάτια του παίκτη.
	// EN: Adds possible moves to the player’s pieces.
	$number_of_moves=0;

	for($x=1;$x<9;$x++) {
		for($y=1;$y<9;$y++) {
			$number_of_moves+=add_valid_moves_to_piece($board,$b,$x,$y);
		}
	}
	return($number_of_moves);
}

function add_valid_moves_to_piece(&$board,$b,$x,$y) {
	// EL: Καλεί τη συνάρτηση κινήσεων για το κομμάτι του παίκτη στο τετράγωνο.
	// EN: Calls the move generator for the player’s piece on the square.
	$number_of_moves=0;
	if($board[$x][$y]['piece_color']==$b) {
		switch($board[$x][$y]['piece']){
			case 'P': $number_of_moves+=pawn_moves($board,$b,$x,$y);break;
			case 'K': $number_of_moves+=king_moves($board,$b,$x,$y);break;
			case 'Q': $number_of_moves+=queen_moves($board,$b,$x,$y);break;
			case 'R': $number_of_moves+=rook_moves($board,$b,$x,$y);break;
			case 'N': $number_of_moves+=knight_moves($board,$b,$x,$y);break;
			case 'B': $number_of_moves+=bishop_moves($board,$b,$x,$y);break;
		}
	} 
	return($number_of_moves);
}

function king_moves(&$board,$b,$x,$y) {
	// EL: Διατηρεί τη θέση για τις κινήσεις βασιλιά στο διδακτικό παράδειγμα.
	// EN: Reserves the king move generator in the teaching example.
	return(0);
}
function queen_moves(&$board,$b,$x,$y) {
	// EL: Διατηρεί τη θέση για τις κινήσεις βασίλισσας στο διδακτικό παράδειγμα.
	// EN: Reserves the queen move generator in the teaching example.
	return(0);
}
function rook_moves(&$board,$b,$x,$y) {
	// EL: Διατηρεί τη θέση για τις κινήσεις πύργου στο διδακτικό παράδειγμα.
	// EN: Reserves the rook move generator in the teaching example.
	return(0);
}

function bishop_moves(&$board,$b,$x,$y) {
	// EL: Διατηρεί τη θέση για τις κινήσεις αξιωματικού στο διδακτικό παράδειγμα.
	// EN: Reserves the bishop move generator in the teaching example.
	return(0);
}

function knight_moves(&$board,$b,$x,$y) {
	// EL: Υπολογίζει τους προορισμούς του ίππου μέσα στη σκακιέρα.
	// EN: Finds the knight’s destinations within the board.
	$m = [
		[2,1],
		[1,2],
		[2,-1],
		[1,-2],
		[-2,1],
		[-1,2],
		[-2,-1],
		[-1,-2],
	];
	$moves=[];
	foreach($m as $t) {
		$x2=$x+$t[0];
		$y2=$y+$t[1];
		if( $x2>=1 && $x2<=8 && $y2>=1 && $y2<=8 &&
			$board[$x2][$y2]['piece_color'] !=$b ) {
			$move=['x'=>$x2, 'y'=>$y2];
			$moves[]=$move;
		}
	}
	$board[$x][$y]['moves'] = $moves;
	return(sizeof($moves));
}

function pawn_moves(&$board,$b,$x,$y) {
	// EL: Υπολογίζει τα μπροστινά βήματα του πιονιού σε κενά τετράγωνα.
	// EN: Finds the pawn’s forward steps to empty squares.

	$direction=($b=='W')?1:-1;
	$start_row = ($b=='W')?2:7;
	$moves=[];

	$next_row = $y + $direction;
	if ($next_row >= 1 && $next_row <= 8 && $board[$x][$next_row]['piece_color'] === null) {
		$move=['x'=>$x, 'y'=>$y+$direction];
		$moves[]=$move;
		if($y==$start_row && $board[$x][$y+2*$direction]['piece_color']==null) {
			$move=['x'=>$x, 'y'=>$y+2*$direction];
			$moves[]=$move;
		}
	}
	$board[$x][$y]['moves'] = $moves;
	return(sizeof($moves));

}

function convert_board(&$orig_board) {
	// EL: Δημιουργεί πρόσβαση ανά x και y με αναφορές στις αρχικές εγγραφές.
	// EN: Indexes the original rows by x and y using references.
	$board=[];
	foreach($orig_board as &$row) {
		$board[$row['x']][$row['y']] = &$row;
	} 
	return($board);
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
