const express = require("express");
const router = express.Router();
const Seat = require("../models/Seat");
const Booking = require("../models/Booking");
const { protect, optionalAuth, restrictTo } = require("../middleware/auth");

const HOLD_DURATION_MINUTES = 10;

router.post("/:id/hold", optionalAuth, async (req, res) => {
  try {
    const seat = await Seat.findById(req.params.id);
    if (!seat) return res.status(404).json({ success: false, message: "Seat not found." });
    if (seat.status !== "available") {
      return res.status(409).json({ success: false, message: "Seat is no longer available." });
    }

    const heldUntil = new Date(Date.now() + HOLD_DURATION_MINUTES * 60 * 1000);
    seat.status = "held";
    seat.heldBy = req.user?._id || null;
    seat.heldUntil = heldUntil;
    await seat.save();

    res.json({ success: true, seat, expiresAt: heldUntil });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete("/:id/hold", optionalAuth, async (req, res) => {
  try {
    const seat = await Seat.findById(req.params.id);
    if (!seat) return res.status(404).json({ success: false, message: "Seat not found." });

    seat.status = "available";
    seat.heldBy = null;
    seat.heldUntil = null;
    await seat.save();

    res.json({ success: true, message: "Seat released." });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/:id/book", optionalAuth, async (req, res) => {
  try {
    const { guestName, guestEmail } = req.body;
    const seat = await Seat.findById(req.params.id).populate("event");

    if (!seat) return res.status(404).json({ success: false, message: "Seat not found." });
    if (seat.status === "booked") {
      return res.status(409).json({ success: false, message: "Seat is already booked." });
    }
    if (seat.status === "available") {
      return res.status(409).json({ success: false, message: "Please hold the seat before booking." });
    }

    if (!req.user && (!guestName || !guestEmail)) {
      return res.status(400).json({ success: false, message: "Guest name and email are required." });
    }

    seat.status = "booked";
    seat.bookedBy = req.user?._id || null;
    seat.heldBy = null;
    seat.heldUntil = null;
    await seat.save();

    const booking = await Booking.create({
      event: seat.event._id,
      seat: seat._id,
      user: req.user?._id || null,
      guestName: guestName || null,
      guestEmail: guestEmail || null,
      amountPaid: seat.price,
    });

    res.status(201).json({ success: true, booking });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/bulk", protect, restrictTo("organizer", "admin"), async (req, res) => {
  try {
    const { eventId, zones } = req.body;
    const seats = [];

    for (const z of zones) {
      const rows = Array.from({ length: z.rows }, (_, i) => String.fromCharCode(65 + i)); // A, B, C...
      for (const row of rows) {
        for (let num = 1; num <= z.seatsPerRow; num++) {
          seats.push({ event: eventId, zone: z.zone, label: z.label, row, number: num, price: z.price });
        }
      }
    }

    const created = await Seat.insertMany(seats, { ordered: false });
    res.status(201).json({ success: true, count: created.length, message: `${created.length} seats created.` });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

module.exports = router;