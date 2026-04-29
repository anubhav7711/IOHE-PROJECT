const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
    },
    date: {
      type: Date,
      required: [true, "Event date is required"],
    },
    time: {
      type: String,
      required: [true, "Event time is required"],
    },
    location: {
      type: String,
      required: [true, "Location is required"],
    },
    category: {
      type: String,
      enum: ["Conference", "Concert", "Business", "Sports", "Workshop", "Other"],
      default: "Other",
    },
    image: {
      type: String,
      default: "🎫",
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

eventSchema.virtual("totalSeats", {
  ref: "Seat",
  localField: "_id",
  foreignField: "event",
  count: true,
});

eventSchema.virtual("availableSeats", {
  ref: "Seat",
  localField: "_id",
  foreignField: "event",
  match: { status: "available" },
  count: true,
});

module.exports = mongoose.model("Event", eventSchema);