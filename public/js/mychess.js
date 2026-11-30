var me = null;
var game_status = null;

$( function() {
    // EL: Σχεδιάζει τη σκακιέρα, φορτώνει τα κομμάτια και συνδέει το κουμπί επαναφοράς.
    // EN: Draws the board, loads the pieces, and binds the reset button.
    draw_empty_board("W");
    fill_board();
    $('#chess_reset').click(reset_board);
    $('#refresh_board').click(fill_board);
    $('#game_initializer').submit(login_to_game);
}
);



function draw_empty_board(color) {
	// EL: Σχεδιάζει τη σκακιέρα από την πλευρά του παίκτη, με σταθερά ID ανά συντεταγμένη.
	// EN: Draws the board from the player's side, keeping coordinate IDs unchanged.
	var draw_init = {
		W: {i1: 8, i2: 0, istep: -1, j1: 1, j2: 9, jstep: 1},
		B: {i1: 1, i2: 9, istep: 1, j1: 8, j2: 0, jstep: -1}
	};
	var view = draw_init[color];
	var t = '<table id="chess_table">';
	for (var i = view.i1; i !== view.i2; i += view.istep) {
		t += '<tr>';
		for (var j = view.j1; j !== view.j2; j += view.jstep) {
			t += '<td class="chess_square" id="square_' + j + '_' + i + '">' + j + ',' + i + '</td>';
		}
		t += '</tr>';
	}
	t += '</table>';
	$('#chess_board').html(t);
}



function fill_board() {
	// EL: Ζητά την τρέχουσα διάταξη από το API και την εμφανίζει στη σκακιέρα.
	// EN: Fetches the current position from the API and displays it on the board.
	$.ajax(
		{	method: "get",
			url: "api.php/v1/board/", 
		 success: fill_board_by_data 
		}
		);
}

function reset_board() {
	// EL: Στέλνει αίτημα επαναφοράς και εμφανίζει τη διάταξη που επιστρέφει το API.
	// EN: Requests a board reset and displays the position returned by the API.
	$.ajax(
		{   method: 'post',
            url: "api.php/v1/board/", 
		 success: fill_board_by_data 
		}
		);
}


function fill_board_by_data(data) {
	// EL: Ενημερώνει το χρώμα κάθε τετραγώνου και την εικόνα του κομματιού από τα δεδομένα του API.
	// EN: Updates each square's color and piece image using the API response.
	for(var i=0;i<data.length;i++) {
		var o = data[i];
		var id = '#square_'+ o.x +'_' + o.y;
		var c = (o.piece!=null)?o.piece_color + o.piece:'';
        var im = (o.piece!=null)?'<img src="images/'+c+'.png" class="piece">':'';
	//	$(id).addClass(o.b_color+'_square');
		$(id).addClass(o.b_color+'_square').html(im);
		
	}
}

function login_to_game(event) {
    // EL: Στέλνει το όνομα του παίκτη με PUT στη διαδρομή του επιλεγμένου χρώματος.
    // EN: Sends the username with PUT to the selected color's route.
    event.preventDefault();
    var username = $('#username').val().trim();
    if (username === '') {
        $('#login_error').text('Enter a username.');
        return;
    }

    var color = $('#pcolor').val();
    $('#login_error').empty();
    $('#chess_login').prop('disabled', true);
    $.ajax({
        url: 'api.php/v1/players/' + color,
        method: 'PUT',
        contentType: 'application/json',
        dataType: 'json',
        data: JSON.stringify({username: username}),
        success: login_result,
        error: login_error,
        complete: enable_login_button
    });
}

function enable_login_button() {
    // EL: Ενεργοποιεί ξανά το κουμπί όταν ολοκληρωθεί το αίτημα εισόδου.
    // EN: Re-enables the button when the join request finishes.
    $('#chess_login').prop('disabled', false);
}

function login_result(data) {
    // EL: Κρατά την απόκριση εισόδου και σχεδιάζει τη σκακιέρα για το χρώμα του παίκτη.
    // EN: Stores the join response and draws the board for the player's color.
    me = data[0];
    $('#game_initializer').hide();
    draw_empty_board(me.piece_color);
    fill_board();
    update_info();
}

function login_error(request) {
    // EL: Εμφανίζει το μήνυμα σφάλματος του API δίπλα στη φόρμα.
    // EN: Displays the API error next to the form.
    var response = request.responseJSON;
    $('#login_error').text(response && response.errormesg
        ? response.errormesg : 'Could not join the game.');
}

function update_info() {
    // EL: Εμφανίζει τα στοιχεία του παίκτη και, όταν υπάρχει, την κατάσταση του παιχνιδιού.
    // EN: Displays the player details and the game state when available.
    var info = "I am Player: " + me.piece_color + ", my name is " + me.username + ", Token=" + me.token;

    if (game_status !== null) {
        info += "\nGame state: " + game_status.status;
        if (game_status.p_turn !== null) {
            info += ", " + game_status.p_turn + " must play now.";
        }
    }

    $('#game_info').text(info);
}
