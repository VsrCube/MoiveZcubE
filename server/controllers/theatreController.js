const theatreModel = require("../models/theatreModel");

function getTheatres(_req, res) {
  const theatres = theatreModel.findAll();
  res.json({ success: true, theatres });
}

function getTheatreById(req, res) {
  const theatre = theatreModel.findById(req.params.id);
  if (!theatre) {
    return res.status(404).json({ success: false, message: "Theatre not found." });
  }
  return res.json({ success: true, theatre });
}

function addTheatre(req, res) {
  const {
    theatreName,
    location,
    balconySeats,
    middleSeats,
    lowerSeats,
    balconySeatPrice,
    middleSeatPrice,
    lowerSeatPrice,
  } = req.body;

  if (!theatreName || !location) {
    return res.status(400).json({ success: false, message: "Theatre name and location are required." });
  }
  if (theatreModel.findByName(theatreName)) {
    return res.status(409).json({ success: false, message: "A theatre with this name already exists." });
  }

  const theatre = theatreModel.create({
    theatreName,
    location,
    adminEmail: req.user.email,
    balconySeats: balconySeats || { rows: 2, cols: 10 },
    middleSeats: middleSeats || { rows: 3, cols: 10 },
    lowerSeats: lowerSeats || { rows: 2, cols: 10 },
    balconySeatPrice: Number(balconySeatPrice) || 400,
    middleSeatPrice: Number(middleSeatPrice) || 280,
    lowerSeatPrice: Number(lowerSeatPrice) || 180,
  });

  return res.status(201).json({ success: true, message: "Theatre created successfully.", theatre });
}

function updateTheatre(req, res) {
  const updated = theatreModel.update(req.params.id, req.body);
  if (!updated) {
    return res.status(404).json({ success: false, message: "Theatre not found." });
  }
  return res.json({ success: true, message: "Theatre updated.", theatre: updated });
}

function deleteTheatre(req, res) {
  const deleted = theatreModel.delete(req.params.id);
  if (!deleted) {
    return res.status(404).json({ success: false, message: "Theatre not found." });
  }
  return res.json({ success: true, message: "Theatre deleted." });
}

module.exports = { getTheatres, getTheatreById, addTheatre, updateTheatre, deleteTheatre };

