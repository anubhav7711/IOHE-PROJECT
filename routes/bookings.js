const express = require("express");
const router = express.Router();
const Booking = require("../models/Booking");
const Seat = require("../models/Seat");
const { protect } = require("../middleware/auth");

router.get("/", protect, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate("event", "title date time location image")
      .populate("seat", "zone row number price label")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: bookings.length, bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get("/:id", protect, async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id })
      .populate("event", "title date time location image")
      .populate("seat", "zone row number price label");

    if (!booking) return res.status(404).json({ success: false, message: "Booking not found." });
    res.json({ success: true, booking });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/bookings/:id — cancel a booking
router.delete("/:id", protect, async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found." });
    if (booking.status === "cancelled") {
      return res.status(400).json({ success: false, message: "Booking is already cancelled." });
    }

    booking.status = "cancelled";
    await booking.save();

    // Free the seat back up
    await Seat.findByIdAndUpdate(booking.seat, {
      status: "available",
      bookedBy: null,
    });

    res.json({ success: true, message: "Booking cancelled and seat released." });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;