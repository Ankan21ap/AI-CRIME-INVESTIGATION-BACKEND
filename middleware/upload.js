const path = require("path");
const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("../config/cloudinary");

const hasCloudinaryConfig =
  !!process.env.CLOUDINARY_CLOUD_NAME &&
  !!process.env.CLOUDINARY_API_KEY &&
  !!process.env.CLOUDINARY_API_SECRET;

const fileFilter = (req, file, cb) => {
  const isValidType =
    file.mimetype.startsWith("image/") || file.mimetype.startsWith("video/");
  if (!isValidType) {
    return cb(new Error("Only image and video files are allowed"));
  }
  cb(null, true);
};

const cloudinaryStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async () => ({
    folder: "fir_uploads",
    resource_type: "auto",
    allowed_formats: ["jpg", "jpeg", "png", "webp", "mp4", "mov", "avi", "mkv"],
  }),
});

const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(process.cwd(), "uploads"));
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/\s+/g, "_");
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const storage = hasCloudinaryConfig ? cloudinaryStorage : diskStorage;
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 },
});

module.exports = upload;
