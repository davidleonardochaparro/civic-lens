const { Op } = require("sequelize");
const { db } = require("../src/db");
const { Issue } = require("../src/schemas/issue.model.js");
const {
  deletePublishedPhoto,
} = require("../src/services/deletePublishedPhoto.js");
const {
  listOlderPublishedPhotoKeys,
} = require("../src/services/listOlderPublishedPhotoKeys.js");

async function reportUnreferencedPhotos() {
  try {
    const args = process.argv.slice(2);
    const shouldDelete = args.length === 1 && args[0] === "--delete";

    if (args.length > 0 && !shouldDelete) {
      throw new Error("Usage: cleanupIssuePhotos.js [--delete]");
    }
    const rows = await Issue.findAll({
      attributes: ["photo_key"],
      where: { photo_key: { [Op.ne]: null } },
      raw: true,
    });

    const referencedKeys = new Set(rows.map((row) => row.photo_key));
    let count = 0;

    for await (const key of listOlderPublishedPhotoKeys()) {
      if (referencedKeys.has(key)) continue;

      if (shouldDelete) {
        const issue = await Issue.findOne({
          attributes: ["id"],
          where: { photo_key: key },
          raw: true,
        });

        if (issue) continue;

        await deletePublishedPhoto(key);
      }

      console.log(key);
      count++;
    }

    const label = shouldDelete ? "Deleted photos" : "Unreferenced photos";
    console.log(`${label} older than 24 hours: ${count}`);
  } finally {
    await db.close();
  }
}

reportUnreferencedPhotos().catch((error) => {
  console.error("Photo cleanup report failed:", error.message);
  process.exitCode = 1;
});
