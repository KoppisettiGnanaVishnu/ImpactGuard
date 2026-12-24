const mongoose = require("mongoose");

const changeSchema = new mongoose.Schema(
  { field: String, kind: String, from: String, to: String },
  { _id: false }
);

// One affected consumer and its owner's decision.
const impactSchema = new mongoose.Schema({
  consumer: { type: mongoose.Schema.Types.ObjectId, ref: "Consumer", required: true },
  name: String,
  owner: String,
  brokenFields: [String],
  decision: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  note: { type: String, trim: true, default: "" },
});

const releaseSchema = new mongoose.Schema(
  {
    api: { type: mongoose.Schema.Types.ObjectId, ref: "Api", required: true, index: true },
    fromVersion: { type: Number, required: true },
    summary: { type: String, required: true, trim: true },
    newResponse: { type: String, required: true },
    changes: [changeSchema],
    impacts: [impactSchema],
    state: { type: String, enum: ["open", "released", "outdated"], default: "open" },
    releasedAt: Date,
  },
  { timestamps: true, toJSON: { virtuals: true }, suppressReservedKeysWarning: true }
);

// Worked out from the decisions each time, so it can never be out of date.
releaseSchema.virtual("status").get(function () {
  if (this.state !== "open") return this.state;
  if (this.impacts.some((impact) => impact.decision === "rejected")) return "rejected";
  if (this.impacts.some((impact) => impact.decision === "pending")) return "blocked";
  return "ready";
});

module.exports = mongoose.model("Release", releaseSchema);
