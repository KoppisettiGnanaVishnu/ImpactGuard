const mongoose = require("mongoose");
const Api = require("../models/Api");
const Consumer = require("../models/Consumer");
const Release = require("../models/Release");
const { findApi, parseResponse } = require("./apiController");
const { findChanges, findBrokenFields } = require("../services/compare");
const { httpError } = require("../middleware/errorHandler");

// Compares the new response with the current one and saves who is affected.
async function checkRelease(req, res) {
  const api = await findApi(req.params.id);
  const { summary, response } = req.body || {};
  const newResponse = parseResponse(response);
  const changes = findChanges(JSON.parse(api.currentResponse), newResponse);

  if (changes.length === 0) throw httpError(400, "No field or type changes were found");

  const consumers = await Consumer.find({ api: api._id });
  const impacts = consumers
    .map((consumer) => ({
      consumer: consumer._id,
      name: consumer.name,
      owner: consumer.owner,
      brokenFields: findBrokenFields(consumer.fields, changes),
    }))
    .filter((impact) => impact.brokenFields.length > 0);

  const release = await Release.create({
    api: api._id,
    fromVersion: api.currentVersion,
    summary,
    newResponse: JSON.stringify(newResponse, null, 2),
    changes,
    impacts,
  });
  res.status(201).json(release);
}

// Saves one owner's decision.
async function decide(req, res) {
  const { id, impactId } = req.params;
  const { decision, note = "" } = req.body || {};

  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(impactId)) {
    throw httpError(400, "Invalid id");
  }
  if (!["approved", "rejected"].includes(decision)) {
    throw httpError(400, "Decision must be approved or rejected");
  }
  if (decision === "rejected" && !String(note).trim()) {
    throw httpError(400, "Write a reason for rejecting");
  }

  const release = await Release.findOneAndUpdate(
    { _id: id, state: "open", "impacts._id": impactId },
    { $set: { "impacts.$.decision": decision, "impacts.$.note": String(note) } },
    { returnDocument: "after" }
  );
  if (!release) throw httpError(409, "This release is closed or does not exist");
  res.json(release);
}

// Makes the new response the current version, only if every owner approved.
async function publish(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(400, "Invalid id");

  // The approval check and the update happen in one database step.
  const release = await Release.findOneAndUpdate(
    {
      _id: id,
      state: "open",
      impacts: { $not: { $elemMatch: { decision: { $ne: "approved" } } } },
    },
    { state: "released", releasedAt: new Date() },
    { returnDocument: "after" }
  );
  if (!release) throw httpError(409, "Blocked: every affected owner must approve first");

  // The version must still be the one this release was compared with.
  const api = await Api.findOneAndUpdate(
    { _id: release.api, currentVersion: release.fromVersion },
    { currentResponse: release.newResponse, $inc: { currentVersion: 1 } }
  );
  if (!api) {
    await Release.updateOne({ _id: id }, { state: "outdated", $unset: { releasedAt: 1 } });
    throw httpError(409, "The API has changed since this check. Please check it again");
  }

  // Other waiting releases were compared with the old version.
  await Release.updateMany({ api: release.api, state: "open" }, { state: "outdated" });
  res.json(release);
}

module.exports = { checkRelease, decide, publish };
