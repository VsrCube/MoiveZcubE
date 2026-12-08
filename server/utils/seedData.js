const { getDb } = require("../config/db");
const bcrypt = require("bcryptjs");
const userModel = require("../models/userModel");
const adminModel = require("../models/adminModel");
const movieModel = require("../models/movieModel");
const theatreModel = require("../models/theatreModel");
const showModel = require("../models/showModel");
const reviewModel = require("../models/reviewModel");
const bookingModel = require("../models/bookingModel");

function formatLocalDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function seedDatabase() {
  const salt = await bcrypt.genSalt(10);

  // Seed default demo user and admin if none exist
  let demoUser = userModel.findByEmail("sarah@imovies.app");
  if (!demoUser && userModel.count() === 0) {
    const hash = await bcrypt.hash("MovieFan@123", salt);
    demoUser = userModel.create({
      username: "sarah_cinema",
      email: "sarah@imovies.app",
      password: hash,
      phone: "+1 555 204 8810",
    });
  }

  let demoAdmin = adminModel.findByEmail("admin@imovies.app");
  if (!demoAdmin && adminModel.count() === 0) {
    const hash = await bcrypt.hash("AdminPass@123", salt);
    demoAdmin = adminModel.create({
      username: "cinema_director",
      email: "admin@imovies.app",
      password: hash,
    });
  }

  if (movieModel.count() > 0) {
    // Upgrade any legacy .svg poster paths to real .jpg posters
    const db = getDb();
    db.prepare("UPDATE movies SET media = REPLACE(media, '.svg', '.jpg') WHERE media LIKE '%.svg%'").run();
    return;
  }

  const seededMovies = [
    {
      movieId: "mov_crimson_eclipse",
      movieName: "Crimson Eclipse",
      description:
        "When an orbital relay goes dark above Neo-Tokyo, a disgraced flight commander has seventy-two minutes to board the drifting station before solar radiation erases every survivor's memory.",
      genres: ["Sci-Fi", "Thriller", "Action"],
      releaseDate: "2026-11-18",
      runtime: 148,
      certification: "UA",
      language: "English",
      cast: ["Elena Vance", "Kenji Sato", "Marcus Thorne", "Aria Lin"],
      media: {
        poster: "/posters/crimson-eclipse.jpg",
        backdrop: "/posters/crimson-eclipse.jpg",
      },
      featured: true,
    },
    {
      movieId: "mov_velvet_noir",
      movieName: "Velvet Noir",
      description:
        "Inside a rain-drenched jazz district, a blind piano tuner overhears a whispered confession that entangles him with the city's sharpest prosecutor and a vanished syndicate ledger.",
      genres: ["Mystery", "Crime", "Drama"],
      releaseDate: "2026-11-24",
      runtime: 132,
      certification: "A",
      language: "English",
      cast: ["Julian Mercer", "Nadia Kurosawa", "Victor Cole"],
      media: {
        poster: "/posters/velvet-noir.jpg",
        backdrop: "/posters/velvet-noir.jpg",
      },
      featured: true,
    },
    {
      movieId: "mov_iron_monsoon",
      movieName: "Iron Monsoon",
      description:
        "During the fiercest coastal storm in half a century, a coastal rail crew fights to rescue stranded passengers from a sinking sea-bridge before the final pier gives way.",
      genres: ["Action", "Drama", "Adventure"],
      releaseDate: "2026-11-29",
      runtime: 156,
      certification: "UA",
      language: "Hindi",
      cast: ["Rohan Kapoor", "Meera Nair", "Kabir Sen"],
      media: {
        poster: "/posters/iron-monsoon.jpg",
        backdrop: "/posters/iron-monsoon.jpg",
      },
      featured: true,
    },
    {
      movieId: "mov_glass_aria",
      movieName: "The Glass Aria",
      description:
        "A prodigy cellist uncovers a century-old unfinished concerto hidden in Vienna's opera vaults, unlocking an obsession that blurs rivalry, love, and madness.",
      genres: ["Drama", "Music", "Romance"],
      releaseDate: "2026-10-14",
      runtime: 124,
      certification: "U",
      language: "English",
      cast: ["Clara Moreau", "Lukas Weber", "Sofia Conti"],
      media: {
        poster: "/posters/glass-aria.jpg",
        backdrop: "/posters/glass-aria.jpg",
      },
      featured: false,
    },
    {
      movieId: "mov_neon_ronin",
      movieName: "Neon Ronin: Zero",
      description:
        "In a megacity governed by predictive algorithms, a courier who carries analog film reels becomes the last person capable of proving a framed murder never happened.",
      genres: ["Action", "Sci-Fi", "Cyberpunk"],
      releaseDate: "2026-12-01",
      runtime: 141,
      certification: "UA",
      language: "Japanese",
      cast: ["Ren Takahashi", "Hana Mori", "Daichi Oda"],
      media: {
        poster: "/posters/neon-ronin.jpg",
        backdrop: "/posters/neon-ronin.jpg",
      },
      featured: true,
    },
    {
      movieId: "mov_silent_harbor",
      movieName: "Silent Harbor",
      description:
        "Three estranged siblings reunite at their family lighthouse for one winter weekend, only to discover the foghorn has been answering signals from beneath the ice.",
      genres: ["Horror", "Mystery", "Thriller"],
      releaseDate: "2026-10-28",
      runtime: 118,
      certification: "A",
      language: "English",
      cast: ["freya Lindqvist", "Tomasz Nowak", "Maya Sterling"],
      media: {
        poster: "/posters/silent-harbor.jpg",
        backdrop: "/posters/silent-harbor.jpg",
      },
      featured: false,
    },
    {
      movieId: "mov_starlight_express",
      movieName: "Starlight Caravan",
      description:
        "An animated cosmic fable following a runaway paper-lantern maker and a pocket-sized automaton crossing a shattered archipelago of floating moons.",
      genres: ["Animation", "Adventure", "Fantasy"],
      releaseDate: "2026-11-12",
      runtime: 109,
      certification: "U",
      language: "English",
      cast: ["Liam Brooks", "Zoe Park", "Oliver Grant"],
      media: {
        poster: "/posters/starlight-caravan.jpg",
        backdrop: "/posters/starlight-caravan.jpg",
      },
      featured: false,
    },
    {
      movieId: "mov_midnight_grand_prix",
      movieName: "Apex: Midnight Run",
      description:
        "An underdog endurance team risks a banned hybrid chassis at the 24-hour Alpine endurance circuit where one wet-lap mistake ends everything.",
      genres: ["Sports", "Action", "Drama"],
      releaseDate: "2026-12-04",
      runtime: 138,
      certification: "UA",
      language: "English",
      cast: ["Mateo Rossi", "Chloe Laurent", "Devon Pierce"],
      media: {
        poster: "/posters/apex-midnight.jpg",
        backdrop: "/posters/apex-midnight.jpg",
      },
      featured: false,
    },
  ];

  for (const m of seededMovies) {
    movieModel.create(m);
  }

  const theatres = [
    theatreModel.create({
      theatreId: "tht_obsidian_imax",
      theatreName: "iMovies Obsidian IMAX",
      location: "Downtown Cinema District, Block A",
      adminEmail: "admin@imovies.app",
      balconySeats: { rows: 2, cols: 10 },
      middleSeats: { rows: 3, cols: 10 },
      lowerSeats: { rows: 2, cols: 10 },
      balconySeatPrice: 420,
      middleSeatPrice: 290,
      lowerSeatPrice: 190,
    }),
    theatreModel.create({
      theatreId: "tht_crimson_dolby",
      theatreName: "Crimson Velvet Dolby Atmos",
      location: "Westside Metro Galleria, Level 4",
      adminEmail: "admin@imovies.app",
      balconySeats: { rows: 2, cols: 8 },
      middleSeats: { rows: 3, cols: 8 },
      lowerSeats: { rows: 2, cols: 8 },
      balconySeatPrice: 380,
      middleSeatPrice: 260,
      lowerSeatPrice: 170,
    }),
    theatreModel.create({
      theatreId: "tht_lumiere_luxe",
      theatreName: "Lumiere Luxe Multiplex",
      location: "Harborfront Promenade",
      adminEmail: "admin@imovies.app",
      balconySeats: { rows: 2, cols: 9 },
      middleSeats: { rows: 2, cols: 9 },
      lowerSeats: { rows: 2, cols: 9 },
      balconySeatPrice: 450,
      middleSeatPrice: 320,
      lowerSeatPrice: 210,
    }),
  ];

  const dates = [formatLocalDate(0), formatLocalDate(1), formatLocalDate(2)];
  const times = ["11:15", "14:45", "18:30", "21:45"];
  const createdShows = [];

  seededMovies.forEach((movie, mIdx) => {
    dates.forEach((date, dIdx) => {
      // Assign 2 theatres per movie per day for rich realistic selection
      const tA = theatres[(mIdx + dIdx) % theatres.length];
      const tB = theatres[(mIdx + dIdx + 1) % theatres.length];

      [tA, tB].forEach((theatre, tOffset) => {
        const showTimesForTheatre = [
          times[(mIdx + tOffset) % times.length],
          times[(mIdx + tOffset + 2) % times.length],
        ];
        showTimesForTheatre.forEach((time, sOffset) => {
          const tickets = showModel.generateTicketsFromTheatre(theatre);
          // Pre-book a few seats on first shows so seat map looks lively
          if (dIdx === 0 && sOffset === 0) {
            ["C4", "C5", "D4", "D5"].forEach((sid) => {
              if (tickets[sid]) {
                tickets[sid].status = "booked";
                tickets[sid].bookingId = "IMV-SEED001";
              }
            });
          }
          const show = showModel.create({
            adminEmail: "admin@imovies.app",
            movieId: movie.movieId,
            theatre,
            showdate: date,
            showtime: time,
            prefilledTickets: tickets,
          });
          createdShows.push(show);
        });
      });
    });
  });

  // Seed initial reviews
  reviewModel.create({
    movieId: "mov_crimson_eclipse",
    userEmail: "sarah@imovies.app",
    username: "sarah_cinema",
    rating: 5,
    comment: "Jaw-dropping IMAX sound design and relentless orbital tension from frame one.",
  });
  reviewModel.create({
    movieId: "mov_velvet_noir",
    userEmail: "sarah@imovies.app",
    username: "sarah_cinema",
    rating: 4,
    comment: "Moody jazz score and razor-sharp twists. Best experienced in a dark Dolby room.",
  });
  reviewModel.create({
    movieId: "mov_neon_ronin",
    userEmail: "critic@imovies.app",
    username: "film_buff",
    rating: 5,
    comment: "Electric choreography and analog texture that feels genuinely fresh.",
  });

  // Seed one past/sample booking for demo user so Bookings & Admin Analytics have immediate real data
  if (demoUser && createdShows[0]) {
    const firstShow = createdShows[0];
    bookingModel.create({
      bookingId: "IMV-DEMO1024",
      userId: demoUser.id,
      userEmail: demoUser.email,
      showId: firstShow.showId,
      movieId: firstShow.movieId,
      movieName: firstShow.movieName,
      theatreName: firstShow.theatreName,
      showdate: firstShow.showdate,
      showtime: firstShow.showtime,
      ticketsData: [
        { seatId: "C4", tier: "middle", price: firstShow.middleSeatPrice },
        { seatId: "C5", tier: "middle", price: firstShow.middleSeatPrice },
      ],
      subtotal: firstShow.middleSeatPrice * 2,
      convenienceFee: 45,
      totalAmount: firstShow.middleSeatPrice * 2 + 45,
      paymentMethod: "card",
      paymentStatus: "paid",
      bookingStatus: "confirmed",
    });
  }
}

module.exports = { seedDatabase, formatLocalDate };

