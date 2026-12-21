const router = require("express").Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs/promises");
const crypto = require("crypto");
const { protect, superAdminOnly } = require("../middleware/authMiddleware");
const { wrap, bad } = require("../utils/http");

const dir = path.join(__dirname, "../../uploads");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024, files: 1 }, // 100MB max
});

function kind(b) {
  if (!b || b.length < 12) return null;
  if (
    b.length >= 8 &&
    b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return "png";
  }
  if (b[0] === 255 && b[1] === 216 && b[2] === 255) {
    return "jpg";
  }
  if (["GIF87a", "GIF89a"].includes(b.subarray(0, 6).toString())) {
    return "gif";
  }
  if (
    b.subarray(0, 4).toString() === "RIFF" &&
    b.subarray(8, 12).toString() === "WEBP"
  ) {
    return "webp";
  }
  // PDF magic bytes: "%PDF"
  if (b.subarray(0, 4).toString() === "%PDF") {
    return "pdf";
  }
  // MP4 / MOV magic bytes: "ftyp" at offset 4
  if (b.subarray(4, 8).toString() === "ftyp") {
    const brand = b.subarray(8, 12).toString();
    return brand === "qt  " ? "mov" : "mp4";
  }
  // WebM magic bytes: EBML header (1A 45 DF A3)
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) {
    return "webm";
  }
  return null;
}

router.use(protect, superAdminOnly);

router.get(
  "/",
  wrap(async (_req, res) => {
    await fs.mkdir(dir, { recursive: true });
    const names = await fs.readdir(dir);
    res.json(
      names
        .filter((n) =>
          /^sjlc-[a-zA-Z0-9-]+\.(png|jpg|jpeg|gif|webp|pdf|mp4|webm|mov)$/.test(n)
        )
        .map((n) => ({ name: n, url: "/uploads/" + n }))
    );
  })
);

router.post(
  "/",
  upload.single("image"),
  wrap(async (req, res) => {
    const ext = req.file && kind(req.file.buffer);
    if (!ext) {
      bad(
        "Only PNG, JPEG, GIF, WEBP images, PDF documents, or MP4/WEBM/MOV videos are allowed"
      );
    }

    await fs.mkdir(dir, { recursive: true });
    const name = "sjlc-" + crypto.randomUUID() + "." + ext;
    await fs.writeFile(path.join(dir, name), req.file.buffer, { flag: "wx" });

    const fileUrl = "/uploads/" + name;
    const message =
      ext === "pdf"
        ? "PDF uploaded"
        : ["mp4", "webm", "mov"].includes(ext)
          ? "Video uploaded"
          : "Image uploaded";

    res.status(201).json({
      message,
      url: fileUrl,
      imageUrl: fileUrl,
    });
  })
);

module.exports = router; 