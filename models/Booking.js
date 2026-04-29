const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    seat: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Seat",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    guestName: { type: String, default: null },
    guestEmail: { type: String, default: null },

    status: {
      type: String,
      enum: ["confirmed", "cancelled"],
      default: "confirmed",
    },
    amountPaid: {
      type: Number,
      required: true,
    },
    bookingRef: {
      type: String,
      unique: true,
    },
  },
  { timestamps: true }
);

bookingSchema.pre("save", function (next) {
  if (!this.bookingRef) {
    this.bookingRef =
      "BK-" +
      Math.random().toString(36).slice(2, 8).toUpperCase();
  }
  next();
});

module.exports = mongoose.model("Booking", bookingSchema);