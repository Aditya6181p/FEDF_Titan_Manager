const sportsData = {

  cricket: {

    sportId: "SP005",

    sportName: "Cricket",

    playersRequired: 11,

    extraPlayers: 4,

    roles: [

      "Captain",

      "Vice Captain",

      "Wicket Keeper",

      "Batsman",

      "Bowler",

      "All Rounder",

    ],

    rules: [

      "20 overs match",

      "Powerplay mandatory",

      "Wicket keeper required",

      "11 players compulsory",

      "Fair play required",

    ],

  },

  football: {

    sportId: "SP002",

    sportName: "Football",

    playersRequired: 11,

    extraPlayers: 5,

    roles: [

      "Captain",

      "Goalkeeper",

      "Defender",

      "Midfielder",

      "Forward",

    ],

    rules: [

      "90 minute game",

      "Goalkeeper mandatory",

      "5 substitutions allowed",

    ],

  },

  basketball: {

    sportId: "SP001",

    sportName: "Basketball",

    playersRequired: 5,

    extraPlayers: 3,

    roles: [

      "Captain",

      "Point Guard",

      "Center",

      "Forward",

    ],

    rules: [

      "4 quarters",

      "24 second shot clock",

      "FIBA rules apply",

    ],

  },

};

export default sportsData;