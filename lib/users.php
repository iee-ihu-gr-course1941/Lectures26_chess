<?php

function show_users(?string $color = null): void {
    // EL: Διαβάζει το όνομα και το χρώμα όλων των παικτών ή ενός συγκεκριμένου χρώματος.
    // EN: Reads the username and color for all players or for one color.
    global $mysqli;

    if ($color === null) {
        $result = $mysqli->query('SELECT username, piece_color FROM players ORDER BY piece_color');
    } else {
        $statement = $mysqli->prepare('SELECT username, piece_color FROM players WHERE piece_color = ?');
        $statement->bind_param('s', $color);
        $statement->execute();
        $result = $statement->get_result();
    }

    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode($result->fetch_all(MYSQLI_ASSOC), JSON_PRETTY_PRINT);
}

function set_user(string $color, $input): void {
    // EL: Δεσμεύει μια ελεύθερη θέση παίκτη και επιστρέφει τα στοιχεία της με το token.
    // EN: Claims a free player slot and returns its details and session token.
    global $mysqli;

    header('Content-Type: application/json; charset=UTF-8');
    $username = is_string($input['username'] ?? null) ? trim($input['username']) : '';
    if (preg_match('/^.{1,20}$/us', $username) !== 1) {
        http_response_code(400);
        echo json_encode(['errormesg' => 'Enter a username of 1 to 20 characters.']);
        return;
    }

    expire_players();
    expire_game();

    $token = bin2hex(random_bytes(16));
    $statement = $mysqli->prepare('UPDATE players
        SET username = ?, token = ?, last_action = NOW()
        WHERE piece_color = ? AND username IS NULL');
    $statement->bind_param('sss', $username, $token, $color);
    $statement->execute();

    $joined = $statement->affected_rows === 1;
    update_game_status();

    if (!$joined) {
        http_response_code(400);
        echo json_encode(['errormesg' => 'This color is unavailable. Choose another color.']);
        return;
    }

    $statement = $mysqli->prepare('SELECT username, piece_color, token, last_action FROM players
        WHERE piece_color = ?');
    $statement->bind_param('s', $color);
    $statement->execute();
    echo json_encode($statement->get_result()->fetch_all(MYSQLI_ASSOC), JSON_PRETTY_PRINT);
}
