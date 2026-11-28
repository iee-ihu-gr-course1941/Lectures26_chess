
$( function() {
    // EL: Σχεδιάζει τη σκακιέρα, φορτώνει τα κομμάτια και συνδέει το κουμπί επαναφοράς.
    // EN: Draws the board, loads the pieces, and binds the reset button.
    draw_empty_board();
    fill_board();
    $('#chess_reset').click(reset_board);
}
);



function draw_empty_board() {
	// EL: Δημιουργεί τα 64 τετράγωνα και δίνει στο καθένα ID με τις συντεταγμένες του.
	// EN: Creates the 64 squares and assigns each a coordinate-based ID.
	var t='<table id="chess_table">';
	for(var i=8;i>0;i--) {
		t += '<tr>';
		for(var j=1;j<9;j++) {
			t += '<td class="chess_square" id="square_'+j+'_'+i+'">' + j +','+i+'</td>'; 
		}
		t+='</tr>';
	}
	t+='</table>';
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