const router = require("express").Router();
const releases = require("../controllers/releaseController");

router.patch("/:id/impacts/:impactId", releases.decide);
router.post("/:id/publish", releases.publish);

module.exports = router;
