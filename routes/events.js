const express = require("express");
const router = express.Router();
const Event = require("../models/Event");
const Seat = require("../models/Seat");
const { protect, restrictTo } = require("../middleware/auth");

router.get("/", async (req, res) => {
  try {
    const { category } = req.query;
    const filter = { isPublished: true };
    if (category) filter.category = category;

    const events = await Event.find(filter)
      .populate("totalSeats")
      .populate("availableSeats")
      .sort({ date: 1 });

    res.json({ success: true, count: events.length, events });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("organizer", "name email")
      .populate("totalSeats")
      .populate("availableSeats");

    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found." });
    }

    res.json({ success: true, event });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/events/:id/seats — seat map grouped by zone
router.get("/:id/seats", async (req, res) => {
  try {
    const seats = await Seat.find({ event: req.params.id }).sort({ zone: 1, row: 1, number: 1 });

    // Group by zone
    const zones = seats.reduce((acc, seat) => {
      if (!acc[seat.zone]) acc[seat.zone] = [];
      acc[seat.zone].push(seat);
      return acc;
    }, {});

    res.json({ success: true, seats, zones });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/events — create event (organizer/admin only)
router.post("/", protect, restrictTo("organizer", "admin"), async (req, res) => {
  try {
    const event = await Event.create({ ...req.body, organizer: req.user._id });
    res.status(201).json({ success: true, event });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/events/:id — update event
router.put("/:id", protect, restrictTo("organizer", "admin"), async (req, res) => {
  try {
    const event = await Event.findOneAndUpdate(
      { _id: req.params.id, organizer: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!event) return res.status(404).json({ success: false, message: "Event not found or not authorized." });
    res.json({ success: true, event });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/events/:id — delete event
router.delete("/:id", protect, restrictTo("organizer", "admin"), async (req, res) => {
  try {
    const event = await Event.findOneAndDelete({ _id: req.params.id, organizer: req.user._id });
    if (!event) return res.status(404).json({ success: false, message: "Event not found or not authorized." });
    await Seat.deleteMany({ event: req.params.id }); // clean up seats too
    res.json({ success: true, message: "Event deleted." });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;